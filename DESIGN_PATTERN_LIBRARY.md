# NIPUNIQ Design Pattern Library
## Quick Reference Guide for Future Development

## 🎨 Color System

### Primary Palette
```css
/* Indigo (Primary Brand) */
--indigo-50:  #eef2ff
--indigo-100: #e0e7ff
--indigo-200: #c7d2fe
--indigo-300: #a5b4fc
--indigo-400: #818cf8
--indigo-500: #6366f1
--indigo-600: #4f46e5  /* PRIMARY */
--indigo-700: #4338ca
--indigo-800: #3730a3
--indigo-900: #312e81

/* Violet (Secondary Brand) */
--violet-500: #8b5cf6
--violet-600: #7c3aed
--violet-700: #6d28d9
```

### Semantic Colors
```css
/* Success */
--emerald-500: #10b981
--emerald-600: #059669

/* Warning */
--amber-500: #f59e0b
--amber-600: #d97706

/* Error */
--red-500: #ef4444
--red-600: #dc2626

/* Slate (Neutrals) */
--slate-50:  #f8fafc
--slate-100: #f1f5f9
--slate-200: #e2e8f0
--slate-500: #64748b
--slate-600: #475569
--slate-700: #334155
--slate-900: #0f172a
```

---

## 🎭 Gradient Patterns

### Brand Gradients
```jsx
// Primary Hero
className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700"

// Primary Button
className="bg-gradient-to-r from-indigo-600 to-violet-600"

// Dark Overlay (on gradients)
className="bg-gradient-to-t from-black/10 to-transparent"

// Light Gradient (cards)
className="bg-gradient-to-br from-slate-50 to-slate-100/50"
```

### Status Gradients
```jsx
// Success
className="bg-gradient-to-br from-emerald-500 to-emerald-600"

// Warning  
className="bg-gradient-to-br from-amber-500 to-orange-600"

// Error
className="bg-gradient-to-br from-red-500 to-rose-600"

// Info
className="bg-gradient-to-br from-indigo-500 to-indigo-600"
```

---

## 📦 Card Components

### Hero Card (Page Headers)
```jsx
<div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-8 sm:p-10 shadow-2xl">
  {/* Overlay for depth */}
  <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
  
  <div className="relative z-10">
    {/* Status Badge */}
    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/90 bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/30 mb-4">
      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
      Live Status
    </div>
    
    {/* Title */}
    <h1 className="text-4xl font-black text-white tracking-tight mb-3">
      Page Title
    </h1>
    
    {/* Description */}
    <p className="text-white/90 text-base max-w-2xl">
      Description text goes here with good contrast on dark background.
    </p>
  </div>
</div>
```

### Metric Card
```jsx
<div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-all">
  <div className="flex items-center justify-between mb-2">
    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
      Metric Name
    </span>
    <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
  </div>
  <strong className="text-3xl font-black text-slate-900 block">
    85%
  </strong>
  <small className="block mt-1 text-xs text-slate-500">
    Supporting text
  </small>
</div>
```

### Content Card
```jsx
<article className="rounded-3xl border-2 border-slate-200 bg-white p-8 shadow-xl hover:shadow-2xl transition-all">
  <h2 className="text-2xl font-black text-slate-900 mb-4">
    Card Title
  </h2>
  <p className="text-slate-600 text-base leading-relaxed">
    Card content with proper typography and spacing.
  </p>
</article>
```

---

## 🎯 Button Patterns

### Primary Button (CTA)
```jsx
<button className="inline-flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white px-8 py-3.5 text-sm font-bold rounded-xl shadow-xl shadow-indigo-500/30 transition-all hover:shadow-2xl hover:scale-105 active:scale-95">
  Button Text
  <svg className="w-5 h-5">→</svg>
</button>
```

### Secondary Button
```jsx
<button className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-sm font-bold text-slate-700 shadow-lg transition-all hover:shadow-xl">
  Secondary Action
</button>
```

### Ghost Button
```jsx
<button className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all">
  Ghost Action
</button>
```

---

## 🏷️ Badge Components

### Status Badge (with pulse)
```jsx
<span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest bg-white/20 backdrop-blur-sm text-white px-4 py-1.5 rounded-full border border-white/30">
  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
  Active
</span>
```

### Success Badge
```jsx
<span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30">
  Completed
</span>
```

### Info Badge
```jsx
<span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 border border-indigo-200">
  New Feature
</span>
```

---

## ⚡ Icon Patterns

### Gradient Icon Box (Large)
```jsx
<div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white flex items-center justify-center shadow-lg">
  <svg className="w-7 h-7">📊</svg>
</div>
```

### Gradient Icon Box (XL - for success states)
```jsx
<div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-2xl shadow-emerald-500/40">
  <svg className="w-12 h-12 text-white" strokeWidth={3}>✓</svg>
</div>
```

### Light Icon Box
```jsx
<div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
  <svg className="w-5 h-5">📄</svg>
</div>
```

---

## 🔄 Loading States

### Spinner (Double Ring)
```jsx
<div className="relative w-16 h-16 mx-auto">
  <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
  <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
</div>
```

### Loading Card
```jsx
<div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
  <div className="relative w-16 h-16 mx-auto mb-5">
    <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
    <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
  </div>
  <h3 className="text-lg font-bold text-slate-900 mb-2">Loading</h3>
  <p className="text-slate-500 text-sm">Please wait...</p>
</div>
```

### Skeleton Shimmer
```jsx
<div className="h-4 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 rounded animate-pulse bg-[length:200%_100%]"></div>
```

---

## ⚠️ Alert Patterns

### Error Alert
```jsx
<div className="rounded-3xl border-2 border-red-200 bg-gradient-to-br from-red-50 to-rose-50 p-8 shadow-xl">
  <div className="flex items-start gap-4">
    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white flex items-center justify-center flex-shrink-0 shadow-lg">
      <svg className="w-6 h-6">⚠️</svg>
    </div>
    <div className="flex-1">
      <p className="font-black text-lg text-slate-900 mb-1">Error Title</p>
      <p className="text-sm text-slate-700">Error message details</p>
    </div>
  </div>
</div>
```

### Success Alert
```jsx
<div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-8 shadow-lg">
  <p className="text-center text-base text-emerald-900 font-medium leading-relaxed">
    Success message with proper contrast on light green background.
  </p>
</div>
```

### Info Alert
```jsx
<div className="rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200 p-8">
  <h3 className="text-xl font-black text-slate-900 flex items-center gap-3 mb-5">
    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center text-sm">
      ℹ️
    </span>
    Info Title
  </h3>
  <p className="text-sm text-slate-700 font-medium">
    Information content goes here.
  </p>
</div>
```

---

## 📊 Progress Indicators

### Step Indicator (Active)
```jsx
<div className="flex flex-col items-center">
  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/40">
    2
  </div>
  <p className="text-xs font-bold text-indigo-700 mt-3">
    Current Step
  </p>
</div>
```

### Step Indicator (Completed)
```jsx
<div className="flex flex-col items-center">
  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/40">
    ✓
  </div>
  <p className="text-xs font-bold text-emerald-700 mt-3">
    Completed
  </p>
</div>
```

### Step Indicator (Upcoming)
```jsx
<div className="flex flex-col items-center">
  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm bg-slate-100 text-slate-500 border-2 border-slate-200">
    4
  </div>
  <p className="text-xs font-bold text-slate-600 mt-3">
    Upcoming
  </p>
</div>
```

---

## 🎨 Typography Scale

### Display (Hero)
```jsx
<h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-3">
  Hero Heading
</h1>
```

### Page Heading
```jsx
<h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2">
  Page Title
</h1>
```

### Section Heading
```jsx
<h2 className="text-2xl font-black text-slate-900 mb-4">
  Section Title
</h2>
```

### Card Heading
```jsx
<h3 className="text-xl font-bold text-slate-900">
  Card Title
</h3>
```

### Body Text (Light BG)
```jsx
<p className="text-base text-slate-600 leading-relaxed">
  Body text with good readability and line height.
</p>
```

### Body Text (Dark BG)
```jsx
<p className="text-base text-white/90 leading-relaxed">
  Body text on dark background with proper opacity.
</p>
```

### Small Text
```jsx
<small className="text-sm text-slate-500">
  Supporting or secondary information
</small>
```

### Label
```jsx
<span className="text-xs font-bold uppercase tracking-wider text-slate-500">
  Label Text
</span>
```

---

## 🎬 Animation Classes

### Hover Lift
```css
transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl
```

### Scale on Hover
```css
transition-all duration-200 hover:scale-105
```

### Active Scale Down
```css
active:scale-95
```

### Pulse Animation
```css
animate-pulse
```

### Spin Animation
```css
animate-spin
```

### Smooth Color Transition
```css
transition-colors duration-200
```

---

## 📐 Spacing System

### Container Padding
```jsx
// Desktop
className="p-8 sm:p-10"

// Mobile
className="p-6"

// Section spacing
className="space-y-8"  // Between major sections
className="space-y-4"  // Between related items
```

### Margins
```jsx
// Hero to content
className="mb-10"

// Section heading to content
className="mb-6"

// Between cards
className="gap-6"  // Desktop grid
className="gap-4"  // Mobile grid
```

---

## 🎯 Border Radius System

```css
/* Small elements */
rounded-lg   /* 8px - buttons, small cards */

/* Standard cards */
rounded-xl   /* 12px - buttons, medium cards */
rounded-2xl  /* 16px - standard cards */

/* Large cards/containers */
rounded-3xl  /* 24px - hero sections, major cards */

/* Pills/badges */
rounded-full /* Infinite radius */
```

---

## 🌈 Shadow System

### Card Shadows
```css
/* Resting state */
shadow-xl

/* Hover state */
hover:shadow-2xl

/* Colored shadow (gradient elements) */
shadow-lg shadow-indigo-500/30
hover:shadow-xl hover:shadow-indigo-500/40
```

### Elevation Layers
```css
/* Level 1: Subtle */
shadow-sm

/* Level 2: Card */
shadow-lg

/* Level 3: Elevated */
shadow-xl

/* Level 4: Modal/Floating */
shadow-2xl
```

---

## 🎨 Usage Examples by Page Type

### Dashboard/Home Page
- Hero with dark gradient header
- Metric cards with light gradients
- Action cards with hover effects
- Professional spacing and shadows

### Form/Input Page
- Light background with subtle gradient
- Clear input focus states
- Gradient submit button
- Error states with colored backgrounds

### Results/Analytics Page
- Dark gradient hero with key metric
- Multiple elevated metric cards
- Charts with proper theming
- Clear visual hierarchy

### Success/Completion Page
- Large gradient success icon
- Celebratory gradient backgrounds
- Clear next steps with iconography
- Prominent CTA for next action

---

## ✅ Accessibility Checklist

- [ ] Text contrast ratio ≥ 4.5:1 (WCAG AA)
- [ ] Focus states visible (3px indigo ring)
- [ ] Touch targets ≥ 44x44px
- [ ] Reduced motion respected
- [ ] Keyboard navigable
- [ ] Screen reader friendly structure
- [ ] Alt text for meaningful images
- [ ] Color not sole indicator

---

## 🚀 Quick Start Template

```jsx
import React from 'react';

export default function ModernPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      <main className="max-w-7xl mx-auto px-6 py-12">
        
        {/* Hero Header */}
        <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-8 shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/90 bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/30 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Status Badge
            </div>
            <h1 className="text-4xl font-black text-white tracking-tight mb-3">
              Page Title
            </h1>
            <p className="text-white/90 text-base max-w-2xl">
              Page description with good contrast
            </p>
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card Example */}
          <article className="rounded-3xl border-2 border-slate-200 bg-white p-8 shadow-xl hover:shadow-2xl transition-all">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Card Title
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed">
              Card content goes here
            </p>
          </article>

        </div>

      </main>
    </div>
  );
}
```

---

## 📚 Additional Resources

- **Tailwind CSS Docs**: https://tailwindcss.com/docs
- **Color Contrast Checker**: https://webaim.org/resources/contrastchecker/
- **WCAG Guidelines**: https://www.w3.org/WAI/WCAG21/quickref/
- **Gradient Generator**: https://cssgradient.io/

---

**Last Updated**: January 2025  
**Design System Version**: 2.0  
**Status**: Production Ready ✅
