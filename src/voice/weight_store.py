"""Keep CUDA graph addresses stable while returning idle weight memory to Windows."""
import ctypes as c

import torch


class _Location(c.Structure):
    _fields_ = [("type", c.c_uint), ("id", c.c_int)]


class _Allocation(c.Structure):
    _fields_ = [("type", c.c_uint), ("handles", c.c_uint), ("location", _Location),
                ("metadata", c.c_void_p), ("flags", c.c_uint64)]


class _Access(c.Structure):
    _fields_ = [("location", _Location), ("flags", c.c_uint)]


class WeightStore:
    """One worker owns one private mapping for its lifetime. Weights are read-only."""

    def _call(self, function, *args):
        status = getattr(self.driver, function)(*args)
        if status:
            raise RuntimeError(f"{function} failed: {status}")

    def __init__(self, modules):
        torch.empty(1, device="cuda:0")  # Initialize the worker's CUDA context.
        self.driver = c.WinDLL("nvcuda.dll")
        device = _Location(1, 0)  # CU_MEM_LOCATION_TYPE_DEVICE, ordinal 0
        self.prop = _Allocation(1, 0, device, None, 0)  # Pinned device memory, no exported handle.
        self.access = _Access(device, 3)  # CU_MEM_ACCESS_FLAGS_PROT_READWRITE
        step = c.c_size_t()
        self._call("cuMemGetAllocationGranularity", c.byref(step), c.byref(self.prop), 0)
        rows = []
        size = 0
        for module in modules:
            for layer in module.modules():
                for name, param in layer.named_parameters(recurse=False):
                    if param.nbytes >= 65536 and param.is_contiguous():
                        rows.append((layer, name, param, size))
                        size += (param.nbytes + 255) // 256 * 256

        self.host = torch.empty(size, dtype=torch.uint8)
        for _, _, param, start in rows:
            self.host[start:start + param.nbytes].copy_(param.detach().reshape(-1).view(torch.uint8))
        self.size = c.c_size_t((size + step.value - 1) // step.value * step.value)
        self.ptr = c.c_uint64()
        zero = c.c_uint64(0)
        self._call("cuMemAddressReserve", c.byref(self.ptr), self.size, zero, zero, zero)
        self.mapped = False
        try:
            self._map()
            self.__cuda_array_interface__ = dict(shape=(size,), typestr="|u1", data=(self.ptr.value, False), version=3)
            self.gpu = torch.as_tensor(self, device="cuda:0")
            if self.gpu.data_ptr() != self.ptr.value:
                raise RuntimeError("CUDA view must reference the reserved address")
            self.gpu.copy_(self.host)
            replacements = []
            for layer, name, param, start in rows:
                view = self.gpu[start:start + param.nbytes].view(param.dtype).view(param.shape)
                replacements.append((layer, name, torch.nn.Parameter(view, requires_grad=False)))
        except Exception:
            if self.mapped:
                self.park()
            self._call("cuMemAddressFree", self.ptr, self.size)
            raise
        for layer, name, replacement in replacements:
            setattr(layer, name, replacement)

    def _map(self):
        handle = c.c_uint64()
        zero = c.c_uint64(0)
        self._call("cuMemCreate", c.byref(handle), self.size, c.byref(self.prop), zero)
        try:
            self._call("cuMemMap", self.ptr, self.size, zero, handle, zero)
            self.mapped = True
        finally:
            self._call("cuMemRelease", handle)
        self._call("cuMemSetAccess", self.ptr, self.size, c.byref(self.access), c.c_size_t(1))

    def park(self):
        torch.cuda.synchronize()
        self._call("cuMemUnmap", self.ptr, self.size)
        self.mapped = False

    def wake(self):
        self._map()
        self.gpu.copy_(self.host)
