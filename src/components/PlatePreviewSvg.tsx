import { MenuItemId } from '../data/menu';

interface PlatePreviewSvgProps {
  items: MenuItemId[];
}

export function PlatePreviewSvg({ items }: PlatePreviewSvgProps) {
  const has = (id: MenuItemId) => items.includes(id);

  return (
    <svg
      viewBox="0 0 180 112"
      className="h-24 w-full max-w-[180px] shrink-0 select-none"
      role="img"
      aria-label="Minh họa dĩa cơm tấm đang lắp ráp"
    >
      {/* Subtle table mat shadow */}
      <ellipse cx="74" cy="60" rx="54" ry="44" fill="#D8CEBC" opacity="0.65" />

      {/* Ceramic Saigon plate */}
      <ellipse cx="72" cy="56" rx="52" ry="42" fill="#FFFFFF" stroke="#C7BEB0" strokeWidth="2.5" />
      <ellipse cx="72" cy="56" rx="41" ry="32" fill="none" stroke="#EAE4D8" strokeWidth="1.5" />

      {/* Broken rice mound (Cơm tấm) */}
      {has('com') && (
        <g>
          <ellipse cx="58" cy="60" rx="25" ry="20" fill="#FAF6EE" stroke="#E2D9C8" strokeWidth="1.5" />
          <circle cx="50" cy="55" r="1.4" fill="#E3DAC8" />
          <circle cx="62" cy="64" r="1.4" fill="#E3DAC8" />
          <circle cx="56" cy="49" r="1.4" fill="#E3DAC8" />
          <circle cx="66" cy="56" r="1.4" fill="#E3DAC8" />
        </g>
      )}

      {/* Bì (shredded pork skin) */}
      {has('bi') && (
        <g>
          <ellipse cx="44" cy="39" rx="14" ry="9" fill="#E0B174" stroke="#B6803E" strokeWidth="1.2" />
          <path d="M36 39 Q44 34 52 38 M38 42 Q45 38 51 43" stroke="#A6702E" strokeWidth="1.2" fill="none" />
        </g>
      )}

      {/* Chả trứng (steamed egg meatloaf slice) */}
      {has('cha') && (
        <g>
          <path
            d="M66 24 L92 28 L86 44 L62 40 Z"
            fill="#F2BF49"
            stroke="#B67C17"
            strokeWidth="1.4"
          />
          <path d="M66 24 L92 28 L91 31 L65 27 Z" fill="#C95620" />
        </g>
      )}

      {/* Sườn nướng chín (caramelized grilled pork chop) */}
      {has('suon') && (
        <g transform="rotate(-12 88 58)">
          <ellipse cx="88" cy="58" rx="23" ry="15" fill="#B84B1B" stroke="#6E280B" strokeWidth="1.8" />
          <line x1="76" y1="48" x2="82" y2="68" stroke="#4D1A06" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="86" y1="45" x2="92" y2="70" stroke="#4D1A06" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="96" y1="48" x2="101" y2="66" stroke="#4D1A06" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="107" cy="54" r="4.2" fill="#F8F1E5" stroke="#B84B1B" strokeWidth="1.2" />
        </g>
      )}

      {/* Trứng ốp la (sunny-side-up egg) */}
      {has('opla') && (
        <g>
          <ellipse cx="64" cy="76" rx="15" ry="10.5" fill="#FFFFFF" stroke="#D9D2C5" strokeWidth="1.4" />
          <circle cx="64" cy="75" r="5.8" fill="#F59E0B" />
          <circle cx="62.2" cy="73.5" r="1.8" fill="#FEF08A" opacity="0.8" />
        </g>
      )}

      {/* Mỡ hành (green scallion oil) */}
      {has('mohanh') && (
        <g>
          <ellipse cx="56" cy="58" rx="9" ry="5.5" fill="#3B8C40" opacity="0.88" />
          <circle cx="52" cy="57" r="2" fill="#215A26" />
          <circle cx="60" cy="59" r="1.8" fill="#63B867" />
        </g>
      )}

      {/* Đồ chua (pickled carrot & daikon) */}
      {has('dochua') && (
        <g>
          <ellipse cx="98" cy="78" rx="10" ry="6.5" fill="#EA6A2B" opacity="0.92" />
          <path d="M92 78 L104 75 M94 81 L102 80" stroke="#FFF7ED" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {/* Canh khổ qua (side soup bowl) */}
      {has('canh') && (
        <g>
          <circle cx="148" cy="64" r="23" fill="#FFFFFF" stroke="#B7AEA0" strokeWidth="2.2" />
          <circle cx="148" cy="64" r="17.5" fill="#C49A48" opacity="0.35" />
          <circle cx="148" cy="64" r="12.5" fill="#4C8F5C" stroke="#2D6239" strokeWidth="2" />
          <circle cx="148" cy="64" r="6" fill="#D48B6A" />
        </g>
      )}

      {/* Empty plate hint */}
      {items.length === 0 && (
        <text
          x="72"
          y="59"
          textAnchor="middle"
          fill="#9E9282"
          fontSize="11"
          fontWeight="600"
        >
          Dĩa trống
        </text>
      )}
    </svg>
  );
}
