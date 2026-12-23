using System;
using System.IO;
using Shengban;

// Build only. Kokoro v1.1-zh stores 510 length-dependent style rows per voice.
// Keep the decoder's first 128 values intact. Shift only the prosody predictor.
class VoicePack
{
    const int Width = 256, Size = 510 * Width, Count = 103;

    static void Main(string[] args)
    {
        byte[] data = File.ReadAllBytes(args[0]);
        if (data.Length != Count * Size * sizeof(float)) throw new InvalidDataException("Unexpected voice format");
        var source = new float[Count * Size];
        Buffer.BlockCopy(data, 0, source, 0, data.Length);
        var output = (float[])source.Clone();
        foreach (var voice in VoiceCatalog.Voices)
        {
            bool female = voice.id < 58;
            int lively = (female ? 41 : 89) * Size;
            int calm = (female ? 29 : 71) * Size;
            // Use a smaller upward shift for voices already near the top of their range.
            bool high = voice.group == "夹子音" || voice.group == "可爱音" || voice.id == 54;
            float bright = high ? 0.19f : 0.35f;
            float warm = voice.group == "御姐音" ? -0.16f : -0.29f;
            foreach (string mood in VoiceCatalog.Moods)
            {
                int offset = VoiceCatalog.Slot(voice.id, mood) * Size;
                float amount = mood == "bright" ? bright : mood == "warm" ? warm : 0f;
                Array.Copy(source, voice.id * Size, output, offset, Size);
                for (int row = 0; row < Size; row += Width)
                    for (int j = row + 128; j < row + Width; j++)
                        output[offset + j] += amount * (source[lively + j] - source[calm + j]);
            }
        }
        Buffer.BlockCopy(output, 0, data, 0, data.Length);
        File.WriteAllBytes(args[1], data);
    }
}
