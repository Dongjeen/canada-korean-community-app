// 게시판 아이콘 — 웹 components/BoardIcon.tsx를 react-native-svg로 옮긴 것.
import Svg, { Circle, Path, Rect } from "react-native-svg";
export function BoardIcon({ id, color, size = 20 }: { id: string; color: string; size?: number }) {
  const common = { viewBox: "0 0 24 24", fill: "none", width: size, height: size };
  const s = { stroke: color, strokeWidth: 1.9 };
  switch (id) {
    case "all":
      return (
        <Svg {...common}>
          <Rect x="4" y="4" width="7" height="7" rx="2" fill={color} />
          <Rect x="13" y="4" width="7" height="7" rx="2" fill={color} opacity=".45" />
          <Rect x="4" y="13" width="7" height="7" rx="2" fill={color} opacity=".45" />
          <Rect x="13" y="13" width="7" height="7" rx="2" fill={color} />
        </Svg>
      );
    case "jobs":
      return (
        <Svg {...common}>
          <Rect x="3.5" y="8" width="17" height="11" rx="2.5" {...s} />
          <Path d="M9 8V6.5A2.5 2.5 0 0 1 11.5 4h1A2.5 2.5 0 0 1 15 6.5V8M3.5 13h17" {...s} strokeLinecap="round" />
        </Svg>
      );
    case "market":
      return (
        <Svg {...common}>
          <Path d="M5 4.5h6.2L20 13.3a2 2 0 0 1 0 2.8l-3.9 3.9a2 2 0 0 1-2.8 0L4.5 11.2V5a.5.5 0 0 1 .5-.5Z" {...s} strokeLinejoin="round" />
          <Circle cx="9" cy="9" r="1.6" fill={color} />
        </Svg>
      );
    case "rent":
      return (
        <Svg {...common}>
          <Path d="M4 11 12 4l8 7" {...s} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M6.5 9.5V20h11V9.5" {...s} strokeLinejoin="round" />
          <Circle cx="12" cy="14.5" r="1.7" fill={color} />
          <Path d="M12 16v2" {...s} strokeLinecap="round" />
        </Svg>
      );
    case "homestay":
      return (
        <Svg {...common}>
          <Path d="M4 11 12 4l8 7" {...s} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M6.5 9.5V20h11V9.5" {...s} strokeLinejoin="round" />
          <Path d="M12 17.2s-2.6-1.6-2.6-3.2c0-.8.6-1.4 1.3-1.4.5 0 1 .3 1.3.8.3-.5.8-.8 1.3-.8.7 0 1.3.6 1.3 1.4 0 1.6-2.6 3.2-2.6 3.2Z" fill={color} />
        </Svg>
      );
    case "free":
      return (
        <Svg {...common}>
          <Path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" {...s} strokeLinejoin="round" />
          <Path d="M8 9h8M8 12h5" {...s} strokeLinecap="round" />
        </Svg>
      );
    case "qna":
      return (
        <Svg {...common}>
          <Circle cx="12" cy="12" r="8.5" {...s} />
          <Path d="M9.6 9.2A2.6 2.6 0 1 1 12 11.8c-.8.3-1 .8-1 1.7" {...s} strokeLinecap="round" />
          <Circle cx="11.9" cy="16.8" r="1.2" fill={color} />
        </Svg>
      );
    case "life":
      return (
        <Svg {...common}>
          <Circle cx="12" cy="12" r="8.5" {...s} />
          <Path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" fill={color} />
        </Svg>
      );
    default:
      return null;
  }
}
