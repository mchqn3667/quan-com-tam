import { StaffRole } from '../engine/staffAI';

interface CatAvatarSvgProps {
  variant: 'owner' | StaffRole;
  size?: number;
}

/**
 * Hand-crafted Cats & Soup style cat portrait matching the 2D Canvas renderer
 * (`owner` Orange Tabby, `assistant_chef` Calico, `waiter` Tuxedo, `janitor` Cream/Siamese).
 */
export function CatAvatarSvg({ variant, size = 38 }: CatAvatarSvgProps) {
  const fur =
    variant === 'owner'
      ? '#F59E0B'
      : variant === 'assistant_chef'
        ? '#FFFDF7'
        : variant === 'waiter'
          ? '#1F2937'
          : '#FEF3C7';
  const earStroke = variant === 'janitor' ? '#78350F' : '#29221C';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Warm cream portrait backdrop */}
      <circle cx="22" cy="22" r="20" fill="#FAF4E8" stroke="#D6CCB9" strokeWidth="1.5" />

      {/* Ears */}
      <path
        d="M9 18L8 7L17 13Z"
        fill={variant === 'janitor' ? '#78350F' : fur}
        stroke={earStroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M35 18L36 7L27 13Z"
        fill={variant === 'janitor' ? '#78350F' : fur}
        stroke={earStroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10.5 15.5L10 9.8L15 13Z" fill="#FBCFE8" />
      <path d="M33.5 15.5L34 9.8L29 13Z" fill="#FBCFE8" />

      {/* Plump Head */}
      <ellipse
        cx="22"
        cy="23"
        rx="13.5"
        ry="11.5"
        fill={fur}
        stroke="#29221C"
        strokeWidth="1.6"
      />

      {/* Breed Markings */}
      {variant === 'owner' && (
        <g stroke="#C2410C" strokeWidth="1.6" strokeLinecap="round">
          <line x1="19" y1="13" x2="19" y2="17" />
          <line x1="22" y1="12" x2="22" y2="17.5" />
          <line x1="25" y1="13" x2="25" y2="17" />
        </g>
      )}
      {variant === 'assistant_chef' && (
        <>
          <circle cx="15" cy="18" r="4" fill="#EA580C" />
          <circle cx="29" cy="20" r="3.5" fill="#451A03" />
        </>
      )}
      {variant === 'waiter' && (
        <ellipse cx="22" cy="27.5" rx="7.2" ry="4.8" fill="#FFFFFF" />
      )}
      {variant === 'janitor' && (
        <ellipse cx="22" cy="24.5" rx="7.2" ry="5.5" fill="#92400E" />
      )}

      {/* Owner Chef Hat or Chef Headband */}
      {variant === 'owner' && (
        <rect
          x="15"
          y="4"
          width="14"
          height="9"
          rx="4"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="1.3"
        />
      )}
      {variant === 'assistant_chef' && (
        <rect x="11" y="13" width="22" height="3.2" rx="1.6" fill="#EA580C" />
      )}

      {/* Eyes */}
      <circle cx="17" cy="22.5" r="2.1" fill={variant === 'waiter' ? '#FFFFFF' : '#111827'} />
      <circle cx="27" cy="22.5" r="2.1" fill={variant === 'waiter' ? '#FFFFFF' : '#111827'} />
      <circle cx="16.4" cy="21.8" r="0.7" fill={variant === 'waiter' ? '#111827' : '#FFFFFF'} />
      <circle cx="26.4" cy="21.8" r="0.7" fill={variant === 'waiter' ? '#111827' : '#FFFFFF'} />

      {/* Pastel Blush Cheeks */}
      <ellipse cx="13.5" cy="25.5" rx="2.6" ry="1.5" fill="#F472B6" fillOpacity="0.55" />
      <ellipse cx="30.5" cy="25.5" rx="2.6" ry="1.5" fill="#F472B6" fillOpacity="0.55" />

      {/* Pink Nose & 'w' Mouth */}
      <circle cx="22" cy="25.5" r="1.2" fill="#FB7185" />
      <path
        d="M19.5 27.2 Q20.7 28.8 22 27.2 Q23.3 28.8 24.5 27.2"
        stroke={variant === 'janitor' ? '#FEF3C7' : '#29221C'}
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Neck Accessories: Chef Red Scarf / Waiter Bow Tie / Janitor Khăn Rằn */}
      {variant === 'owner' && (
        <rect x="14.5" y="33.5" width="15" height="4" rx="2" fill="#DC2626" />
      )}
      {variant === 'waiter' && (
        <path d="M22 35.5 L18 33.5 V37.5 Z M22 35.5 L26 33.5 V37.5 Z" fill="#DC2626" />
      )}
      {variant === 'janitor' && (
        <g>
          <rect x="14.5" y="33.5" width="15" height="4" rx="2" fill="#1E1B18" />
          <rect x="17" y="34" width="2.2" height="2.8" fill="#F8FAFC" />
          <rect x="21" y="34" width="2.2" height="2.8" fill="#F8FAFC" />
          <rect x="25" y="34" width="2.2" height="2.8" fill="#F8FAFC" />
        </g>
      )}
    </svg>
  );
}
