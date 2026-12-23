using System;

namespace Shengban
{
    // Keep the user's saved voice ID independent of the slots in the generated pack.
    internal static class VoiceCatalog
    {
        internal sealed class Speaker
        {
            public int id;
            public string name;
            public string style;
            public string group;

            internal Speaker(int number, string label, string tone, string section = null)
            {
                id = number;
                name = label;
                style = tone;
                group = section ?? (number < 58 ? "自然女声" : "自然男声");
            }
        }

        internal static readonly Speaker[] Voices = {
            new Speaker(52, "晴晴", "轻快女声"), new Speaker(44, "小禾", "明亮女声"),
            new Speaker(21, "小鹿", "清甜女声"), new Speaker(16, "知夏", "爽朗女声"),
            new Speaker(6, "阿梨", "温和女声"), new Speaker(28, "晚晴", "轻柔女声"),

            new Speaker(29, "云岚", "清冷御姐", "御姐音"), new Speaker(46, "沉月", "低音御姐", "御姐音"),
            new Speaker(13, "青黛", "沉稳御姐", "御姐音"), new Speaker(24, "凌霜", "飒爽御姐", "御姐音"),
            new Speaker(11, "桃桃", "甜软夹子", "夹子音"), new Speaker(36, "蜜柚", "明亮夹子", "夹子音"),
            new Speaker(40, "啾啾", "俏皮夹子", "夹子音"), new Speaker(27, "绵绵", "轻柔夹子", "夹子音"),
            new Speaker(39, "糯米", "软萌可爱", "可爱音"), new Speaker(23, "泡芙", "奶声可爱", "可爱音"),
            new Speaker(53, "糖糖", "甜糯可爱", "可爱音"), new Speaker(14, "布丁", "轻快可爱", "可爱音"),
            new Speaker(38, "小满", "元气开朗", "元气女声"), new Speaker(20, "柠檬", "元气俏皮", "元气女声"),
            new Speaker(54, "夏橙", "元气甜亮", "元气女声"),
            new Speaker(19, "晚风", "温柔耳语", "温柔女声"), new Speaker(4, "若溪", "温柔知性", "温柔女声"),
            new Speaker(17, "予安", "温柔陪伴", "温柔女声"),

            new Speaker(61, "阿辰", "随和男声"), new Speaker(58, "子阳", "清朗男声"),
            new Speaker(71, "景深", "低沉男声"), new Speaker(89, "小宇", "阳光男声"),
            new Speaker(80, "南风", "温暖男声"), new Speaker(95, "江川", "沉稳男声")
        };

        internal static readonly string[] Moods = { "original", "bright", "warm" };

        internal static int Slot(int speaker, string mood)
        {
            int index = Array.FindIndex(Voices, v => v.id == speaker);
            int mode = Array.IndexOf(Moods, mood);
            if (index < 0 || mode < 0) throw new ArgumentException("未知音色或语气");
            return 3 + index * Moods.Length + mode;
        }

        internal static string Sample(int speaker, string mood)
        {
            return (mood == "original" ? "" : mood + "/") + speaker + ".wav";
        }
    }
}
