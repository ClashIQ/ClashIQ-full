# ExamArena — Design System

> **Status:** Draft v1.0 — Awaiting approval before implementation begins.
> Applies to both the mobile app and the admin panel with platform-specific adaptations.

---

## 1. Design Principles

| Principle | Description |
|---|---|
| **Gaming-First** | Mobile app feels like a polished gaming app, not a coaching website |
| **Clarity** | Information hierarchy is always obvious — no clutter |
| **Performance perception** | Smooth animations make the app feel fast |
| **Consistency** | Same color, spacing, and type rules applied everywhere |
| **Accessibility** | Sufficient contrast, readable font sizes, touch targets ≥ 44px |

---

## 2. Color Palette

### Core Colors

| Token | Hex | Usage |
|---|---|---|
| `color.background.primary` | `#0A0F1E` | Main screen backgrounds (mobile) |
| `color.background.secondary` | `#111827` | Card backgrounds, surfaces |
| `color.background.tertiary` | `#1F2937` | Input backgrounds, elevated cards |
| `color.accent.blue` | `#3B82F6` | Primary CTA, links, active states |
| `color.accent.blue.light` | `#60A5FA` | Hover/focus states |
| `color.accent.purple` | `#8B5CF6` | Secondary accent, XP indicators |
| `color.accent.purple.light` | `#A78BFA` | Badges, achievements |
| `color.success` | `#10B981` | Correct answers, wins |
| `color.error` | `#EF4444` | Wrong answers, losses, errors |
| `color.warning` | `#F59E0B` | Timer warnings, caution states |
| `color.text.primary` | `#F9FAFB` | Main body text |
| `color.text.secondary` | `#9CA3AF` | Subtitles, metadata |
| `color.text.muted` | `#6B7280` | Placeholders, disabled text |
| `color.border` | `#374151` | Card borders, dividers |
| `color.border.focus` | `#3B82F6` | Focused inputs |

### Admin Panel Extensions

The admin panel uses the same core palette but with a slightly lighter background for a SaaS dashboard feel:

| Token | Hex | Usage |
|---|---|---|
| `color.admin.bg` | `#0F172A` | Admin sidebar |
| `color.admin.surface` | `#1E293B` | Admin card backgrounds |
| `color.admin.border` | `#334155` | Admin borders |

---

## 3. Typography

### Mobile Font Stack
Primary: **Inter** (Google Fonts via expo-font)
Fallback: System default sans-serif

| Token | Size | Weight | Line Height | Usage |
|---|---|---|---|---|
| `type.display` | 32px | 800 | 40px | Battle result hero text |
| `type.h1` | 28px | 700 | 36px | Screen titles |
| `type.h2` | 22px | 700 | 30px | Section headings |
| `type.h3` | 18px | 600 | 26px | Card titles |
| `type.body.lg` | 16px | 400 | 24px | Primary body text |
| `type.body` | 14px | 400 | 22px | Secondary body |
| `type.caption` | 12px | 400 | 18px | Metadata, timestamps |
| `type.label` | 12px | 600 | 16px | Labels, badges |
| `type.button` | 16px | 600 | 24px | Button text |

### Admin Font Stack
Primary: **Inter** (via Tailwind CSS default stack)

Admin uses the same scale via Tailwind classes (`text-sm`, `text-base`, `text-lg`, etc.).

---

## 4. Spacing Scale

Based on a 4px base unit.

| Token | Value | Usage |
|---|---|---|
| `space.1` | 4px | Tight internal padding |
| `space.2` | 8px | Component internal padding |
| `space.3` | 12px | Small gaps between elements |
| `space.4` | 16px | Default component padding |
| `space.5` | 20px | Comfortable padding |
| `space.6` | 24px | Section padding |
| `space.8` | 32px | Large section gaps |
| `space.10` | 40px | Screen-level padding |
| `space.12` | 48px | Extra large |

---

## 5. Border Radius

| Token | Value | Usage |
|---|---|---|
| `radius.sm` | 6px | Badges, small chips |
| `radius.md` | 10px | Buttons, input fields |
| `radius.lg` | 14px | Cards |
| `radius.xl` | 20px | Bottom sheets, large cards |
| `radius.full` | 9999px | Circular avatars, pills |

---

## 6. Component Specifications

### 6.1 Button (Mobile)

```
Variants: primary | secondary | ghost | danger
Sizes: sm | md | lg

Primary:
  Background: color.accent.blue
  Text: white, type.button
  Border radius: radius.md
  Padding: 14px vertical, 20px horizontal
  Pressed state: opacity 0.85
  Disabled: opacity 0.5

Secondary:
  Background: transparent
  Border: 1.5px solid color.accent.blue
  Text: color.accent.blue

Ghost:
  Background: transparent
  Text: color.text.primary
  No border

Danger:
  Background: color.error
  Text: white
```

### 6.2 Card (Mobile)

```
Background: color.background.secondary
Border: 1px solid color.border
Border radius: radius.lg
Padding: space.4 (16px)
Shadow: 0 4px 12px rgba(0,0,0,0.4)
```

### 6.3 Input (Mobile)

```
Background: color.background.tertiary
Border: 1px solid color.border
Border radius: radius.md
Padding: 14px horizontal, 12px vertical
Text: color.text.primary, type.body.lg
Placeholder: color.text.muted
Focus border: color.border.focus
Error border: color.error
Minimum height: 52px
```

### 6.4 Answer Option Card (Mobile — Battle)

```
Default:
  Background: color.background.secondary
  Border: 1.5px solid color.border
  Border radius: radius.lg
  Text: color.text.primary

Selected:
  Border: 1.5px solid color.accent.blue
  Background: rgba(59,130,246,0.1)

Correct (revealed):
  Border: 1.5px solid color.success
  Background: rgba(16,185,129,0.15)

Incorrect (revealed):
  Border: 1.5px solid color.error
  Background: rgba(239,68,68,0.15)
```

### 6.5 XP Bar (Mobile)

```
Track: color.background.tertiary, radius.full, height 8px
Fill: linear gradient color.accent.blue → color.accent.purple
Animated: Reanimated width transition on XP gain
```

### 6.6 Timer (Mobile — Battle)

```
> 10 seconds remaining: color.accent.blue
5–10 seconds remaining: color.warning
< 5 seconds remaining:  color.error + pulse animation
```

### 6.7 StatCard (Admin)

```
Background: color.admin.surface
Border: 1px solid color.admin.border
Border radius: 12px
Padding: 24px
Icon: top-left, 40x40px colored icon box
Value: 32px, font-weight 700, color.text.primary
Label: 14px, color.text.secondary
Trend indicator: +N% in green or red
```

### 6.8 Table (Admin)

```
Header row: color.admin.surface, font-weight 600, uppercase, 12px, color.text.secondary
Body rows: alternating background at opacity 0.03
Hover row: color.accent.blue at opacity 0.05
Dividers: color.admin.border
Pagination: below table, page number buttons
```

---

## 7. Iconography

Mobile: **@expo/vector-icons** (Ionicons set)
Admin: **Lucide React** (`lucide-react` package)

Icon sizes:
- Navigation icons: 24px
- Card decorative icons: 20px
- Inline text icons: 16px
- Stat card icons: 28px

Icon color follows text color of context (primary, secondary, accent).

---

## 8. Animation Guidelines

Mobile (React Native Reanimated):

| Animation | Spec |
|---|---|
| Screen transitions | Slide-in from right, 250ms ease-out |
| Answer selection | Scale 0.97 → 1.0 on press, 150ms |
| XP bar fill | Width animate on mount, 600ms ease-out |
| Correct answer reveal | Green flash + scale 1.03, 200ms |
| Wrong answer reveal | Red shake (translateX), 300ms |
| Battle countdown | Number scale from 1.5 → 1.0, 800ms per count |
| Matchmaking spinner | Rotation loop, 1000ms per revolution |
| Tab bar active icon | Scale 1.0 → 1.15, 150ms |

Admin (CSS transitions):
- Sidebar toggle: width 280ms ease-in-out
- Modals: opacity + translateY, 200ms ease-out
- Button hover: background-color 150ms
- Table row hover: background 100ms

**Avoid:** Animations longer than 600ms on interactions. Animations that play on every render. Parallax effects on lists.

---

## 9. Screen Layout — Mobile

```
Safe area insets respected on all screens.

Standard screen layout:
┌─────────────────────┐
│ StatusBar            │
│ Header (optional)    │  height: 56px
├─────────────────────┤
│                     │
│ Scrollable content  │  flex: 1, paddingHorizontal: 16px
│                     │
└─────────────────────┘
│ Bottom Tab Bar       │  height: 64px + safe area
└─────────────────────┘

Touch targets: minimum 44x44px
List item height: minimum 56px
Card gap: 12px
```

## 10. Screen Layout — Admin

```
Desktop layout (≥1280px):
┌──────────┬────────────────────────────────┐
│          │ Top Bar                 height: 64px│
│ Sidebar  ├────────────────────────────────┤
│ 280px    │                                │
│          │ Page Content                   │
│          │ padding: 24px                  │
│          │                                │
└──────────┴────────────────────────────────┘

Mobile layout (<768px):
- Sidebar collapses to hamburger menu
- Content takes full width
- Top bar shows hamburger + title
```

---

## 11. Coding the Design System

### Mobile: `src/constants/theme.ts`
```typescript
export const Colors = {
  background: { primary: '#0A0F1E', secondary: '#111827', tertiary: '#1F2937' },
  accent: { blue: '#3B82F6', blueLight: '#60A5FA', purple: '#8B5CF6', purpleLight: '#A78BFA' },
  status: { success: '#10B981', error: '#EF4444', warning: '#F59E0B' },
  text: { primary: '#F9FAFB', secondary: '#9CA3AF', muted: '#6B7280' },
  border: { default: '#374151', focus: '#3B82F6' },
};

export const Spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 };

export const Radius = { sm: 6, md: 10, lg: 14, xl: 20, full: 9999 };

export const Typography = {
  display: { fontSize: 32, fontWeight: '800', lineHeight: 40 },
  h1: { fontSize: 28, fontWeight: '700', lineHeight: 36 },
  h2: { fontSize: 22, fontWeight: '700', lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600', lineHeight: 26 },
  bodyLg: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  body: { fontSize: 14, fontWeight: '400', lineHeight: 22 },
  caption: { fontSize: 12, fontWeight: '400', lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
  button: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
} as const;
```

### Admin: `tailwind.config.ts`
```typescript
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: { primary: '#0A0F1E', secondary: '#111827', tertiary: '#1F2937' },
        accent: { blue: '#3B82F6', purple: '#8B5CF6' },
        admin: { bg: '#0F172A', surface: '#1E293B', border: '#334155' },
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui'] },
      borderRadius: { DEFAULT: '10px', lg: '14px', xl: '20px' },
    },
  },
  plugins: [],
};
```
