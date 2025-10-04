# CV RAG Chat Application - Design Guidelines

## Design Approach

**Selected Approach:** Design System (Utility-Focused)
- **Primary Reference:** Linear's minimalist productivity aesthetic combined with ChatGPT's conversational interface patterns
- **Rationale:** Professional tool requiring efficiency, clarity, and information density with clean chat interactions
- **Core Principle:** Functional elegance - every element serves the user's goal of efficiently querying CV data

## Color Palette

**Dark Mode Primary** (Default):
- Background Base: 220 15% 8%
- Surface Elevated: 220 15% 12%
- Surface Interactive: 220 15% 16%
- Border Subtle: 220 10% 22%
- Text Primary: 220 10% 95%
- Text Secondary: 220 8% 70%

**Light Mode:**
- Background Base: 220 15% 98%
- Surface Elevated: 0 0% 100%
- Surface Interactive: 220 20% 96%
- Border Subtle: 220 10% 88%
- Text Primary: 220 15% 15%
- Text Secondary: 220 10% 45%

**Accent Colors:**
- Primary Action: 215 90% 55% (Blue - for send buttons, links)
- Success/Source Indicator: 145 65% 50% (Green - for CV source tags)
- AI Response: 270 60% 65% (Purple - subtle AI message indicators)

## Typography

**Font Stack:**
- Primary: 'Inter', -apple-system, sans-serif (body, UI elements)
- Monospace: 'JetBrains Mono', 'Courier New', monospace (CV data, technical info)

**Type Scale:**
- Chat Messages: text-base (16px), leading-relaxed
- Timestamps/Metadata: text-xs (12px), text-secondary
- CV Source Tags: text-sm (14px), font-medium
- Question Input: text-base (16px)
- Section Headers: text-lg (18px), font-semibold
- Sample Questions: text-sm (14px)

## Layout System

**Spacing Primitives:** Consistent use of 2, 4, 6, 8, 12, 16 tailwind units
- Message padding: p-4 to p-6
- Section gaps: gap-4 to gap-8
- Container margins: mx-4 to mx-8
- Vertical rhythm: space-y-4 to space-y-6

**Grid Structure:**
- Main Container: max-w-5xl mx-auto (centered, readable width)
- Sidebar (if needed): w-80 fixed (CV list/filters)
- Chat Area: flex-1 with proper constraints
- Input Container: sticky bottom with backdrop blur

## Component Library

**Core Chat Components:**

1. **Message Bubbles:**
   - User Messages: Right-aligned, primary accent background, white text, rounded-2xl
   - AI Responses: Left-aligned, surface elevated background, rounded-2xl
   - Maximum width: max-w-3xl for readability
   - Padding: px-4 py-3
   - Smooth entry animations (fade-up)

2. **CV Source Indicators:**
   - Inline tags below AI responses
   - Pills with success/green background, text-sm
   - Display: "Source: John_Smith_CV.pdf" with subtle icon
   - Clickable to show CV preview (optional modal)

3. **Chat Input:**
   - Sticky bottom container with frosted glass effect (backdrop-blur-xl)
   - Textarea with auto-resize (1-4 lines)
   - Send button with primary accent, rounded-full
   - Character/token counter (text-xs, text-secondary)
   - Border: border-subtle on focus state

4. **Sample Questions Panel:**
   - Grid of 3 clickable question cards
   - Each card: surface-interactive background, hover lift effect
   - Text: "Who has Python experience?" in text-sm
   - Icon prefix (search/question icon)
   - Positioned below header or in empty state

5. **Navigation/Header:**
   - Clean top bar with app title "CV Intelligence"
   - Subtitle: "Ask questions about 28 CVs" (text-sm, text-secondary)
   - Theme toggle (sun/moon icon)
   - Height: h-16 with border-b border-subtle

6. **Empty State:**
   - Centered content when no messages
   - Large heading: "What would you like to know?"
   - Sample questions grid prominently displayed
   - Subtle background pattern or gradient

7. **Loading States:**
   - Typing indicator: Three animated dots in AI message bubble
   - Skeleton loaders for CV data
   - Smooth transitions (transition-all duration-200)

## Visual Enhancements

**Micro-interactions:**
- Message send: Slide-up animation with fade
- Button hover: Subtle scale and brightness shift
- Input focus: Glow effect with primary color
- CV source tags: Gentle pulse on first appearance

**Depth & Hierarchy:**
- Use subtle shadows: shadow-sm for cards, shadow-lg for modals
- Z-index layers: Header (z-10), Sticky Input (z-20), Modals (z-50)
- Backdrop effects on overlays: backdrop-blur-sm with dark overlay

**Icons:**
- Use Heroicons (outline style) via CDN
- Send: paper-airplane, User: user-circle, AI: sparkles
- Sources: document-text, Questions: light-bulb

## Chat-Specific Patterns

**Message Flow:**
- Messages stacked vertically with space-y-4
- Smooth scroll-to-bottom on new messages
- Auto-scroll behavior with manual override indicator

**Conversation History:**
- Each Q&A pair grouped visually
- Subtle divider between conversations (border-t border-subtle)
- Timestamps on hover/compact view

**Response Formatting:**
- Support markdown-style bold, lists in AI responses
- Code blocks with monospace font, darker background
- Preserve line breaks for CV data display

## Responsive Behavior

- Desktop (lg+): Full layout with optional sidebar, max-w-5xl chat
- Tablet (md): Stacked layout, full-width chat, collapsible filters
- Mobile: Single column, bottom input, compact message bubbles (px-3)

This design prioritizes clarity, speed, and professional aesthetics suitable for a CV querying tool while maintaining modern chat interface conventions.