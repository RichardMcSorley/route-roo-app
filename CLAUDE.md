# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Claude Code Instructions

### Custom Agents and Plans
- **`/agents`** - Contains custom agent definitions for specialized tasks
  - Before implementing features, check if a relevant agent exists in this directory
  - Invoke custom agents using the Task tool when their expertise matches the request
  - Each agent file defines its purpose, when to use it, and expected behavior
  - If no matching agent exists, proceed with the task normally
- **`/plans`** - Contains implementation plans for specific features
  - Before implementing features, check if a relevant plan exists in this directory
  - Follow the step-by-step instructions in the plan when implementing the feature
  - Plans provide architecture decisions, file locations, and implementation details
  - If a user requests a feature with a plan, always reference and follow that plan
  - If no matching plan exists, proceed with the implementation normally

**IMPORTANT**: Always check these directories when starting a new feature or task. Custom agents and plans provide project-specific expertise and tested approaches when available.

## Development Commands

- `npm run dev` - Start the Expo development server (with telemetry disabled)
- `npm run build:web` - Build for web platform
- `npm run lint` - Run ESLint checks
- `npx convex dev` - Start Convex development server
- `npx convex deploy` - Deploy Convex functions to production

## Architecture Overview

This is **Route Roo**, a smart delivery route optimization mobile app built with Expo React Native, Convex backend, and Clerk authentication. It uses Expo Router for navigation with a tab-based structure.

### Project Structure
- `app/` - Uses Expo Router file-based routing
  - `app/(auth)/` - Authentication screens (sign-in, sign-up)
  - `app/(tabs)/` - Protected tab navigation with routes list, active route, and settings screens
  - `app/route/` - Route detail and builder screens
  - `app/subscription/` - Subscription/paywall screens
  - `app/providers/` - Context providers for authentication, backend, and RevenueCat
  - `app/_layout.tsx` - Root layout with AuthProvider wrapper
- `components/` - Reusable UI components
  - `RouteCard.tsx` - Route list card component
  - `RouteMap.tsx` - Map display with route polyline
  - `StopCard.tsx` - Individual stop card component
  - `StopsList.tsx` - List of stops in a route
  - `AddStopSearch.tsx` - Address search for adding stops
  - `OptimizeRouteButton.tsx` - Route optimization trigger
  - `NavigateButton.tsx` - Navigation to maps apps
  - `ProgressTracker.tsx` - Delivery progress tracking
  - `FilterTabs.tsx` - Route filter tabs (all, active, completed)
  - `SubscriptionCard.tsx` - Subscription plan display
  - `ProGate.tsx` - Premium feature gating component
- `convex/` - Backend functions and schema
  - `schema.ts` - Database schema (routes, stops, users)
  - `routes.ts` - Route CRUD operations
  - `stops.ts` - Stop management functions
  - `optimization.ts` - Route optimization logic
  - `users.ts` - User management functions
  - `auth.config.ts` - Clerk authentication configuration
- `hooks/` - Custom hooks
  - `useSubscription.ts` - RevenueCat subscription hook
  - `useLocationPermission.ts` - Location permission handling
  - `useDebounce.ts` - Debounce utility hook
  - `useNetworkStatus.ts` - Network connectivity status
- `constants/` - App constants and configuration
- `utils/` - Utility functions
- `docs/` - Documentation files

### Key Architecture Patterns
- Uses TypeScript with strict mode enabled
- Path aliases configured with `@/*` mapping to root directory
- Components follow React Native StyleSheet pattern for styling
- Real-time data synchronization with Convex
- JWT-based authentication with Clerk
- In-app purchases via RevenueCat

### Database Schema
- **Routes table**: `{ _id, userId, name, status, startLocation, endLocation, optimizedAt, totalDistance, estimatedDuration, polyline, createdAt, updatedAt }`
- **Stops table**: `{ _id, routeId, userId, address, latitude, longitude, stopNumber, type, status, packageCount, estimatedTimeMinutes, notes, color, order, createdAt, updatedAt }`
- **Users table**: `{ _id, clerkId, email?, name?, preferences? }`
- Row-level security with user-specific queries using `identity.subject`
- Indexes for efficient queries by user and route

### Authentication & Security
- Protected routes using Clerk's `useAuth` hook
- User-specific data filtering at the database level
- Secure token storage with Expo SecureStore
- JWT tokens with Convex integration

### Backend Integration
- Convex provides real-time database with TypeScript support
- All mutations and queries are type-safe
- Automatic optimistic updates and real-time sync
- Row-level security ensures users only see their own routes

### Navigation Structure
- Root Stack navigator with AuthProvider
- Protected tab navigation with authentication checks
- Three main tabs: Routes (home), Active Route, Settings
- Route detail and builder screens as stack screens
- Authentication flow with sign-in/sign-up screens
- Uses Lucide React Native icons for UI elements

### Styling Approach
- Inline StyleSheet.create() patterns
- Dark theme with color palette (#0A0E1A background, accent colors)
- Platform-specific adjustments (iOS/Android) for tab bar spacing
- No external styling library (no NativeWind/Tailwind)
- Clean UI design with rounded corners and subtle shadows

### Maps & Location
- React Native Maps with Google Maps provider
- Google Places Autocomplete for address search
- Google Directions API for route optimization
- Location permissions for GPS tracking
- Polyline rendering for optimized routes

### Monetization
- RevenueCat for in-app purchases and subscriptions
- Pro features gated with `ProGate` component
- Subscription management in settings

### Development Environment
- Node.js 18+ required
- Expo SDK 54
- React 19.1.0 and React Native 0.81.4
- TypeScript 5.9 with strict mode
- ESLint with Expo flat config
- No testing framework configured

### Configuration Files
- `app.json` - Expo configuration with typed routes enabled
- `eas.json` - EAS Build configuration
- `tsconfig.json` - TypeScript config extending Expo base with path aliases
- `eslint.config.js` - ESLint flat configuration
- `.env.example` - Environment variables template
- `convex.json` - Convex project configuration

### Environment Variables
Required environment variables (see `.env.example`):
- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk authentication
- `EXPO_PUBLIC_CONVEX_URL` - Convex backend URL
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` - Google Maps (Android)
- `EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY` - Google Maps (iOS)
- `EXPO_PUBLIC_REVENUECAT_API_KEY` - RevenueCat subscriptions

Server-side (Convex Dashboard):
- `CLERK_JWT_ISSUER_DOMAIN` - Clerk JWT issuer
- `GOOGLE_MAPS_API_KEY` - Server-side Google Maps API
- `GEMINI_API_KEY` - Gemini AI for address extraction

### API Key Management
When implementing features that require API keys:
1. Ask the user to provide the API key
2. Add the key to `.env.local` file yourself (create the file if it doesn't exist)
3. Update `.env.example` with a placeholder entry for documentation
4. Never ask the user to manually edit environment files - handle it for them

### Convex Backend Development
**IMPORTANT**: When implementing any features or changes that involve Convex:
- ALWAYS refer to and follow the guidelines in `convexGuidelines.md`
- This file contains critical best practices for:
  - Function syntax (queries, mutations, actions, internal functions)
  - Validators and type safety
  - Schema definitions and index usage
  - File storage patterns
  - Scheduling and cron jobs
  - Database queries and performance optimization
- Following these guidelines ensures type safety, proper security, and optimal performance
- Never deviate from these patterns without explicit user approval

### Documentation Lookup
**IMPORTANT**: When looking up documentation for libraries or frameworks:
- ALWAYS use the Context7 MCP tool if available

### Modular Code Best Practice
**IMPORTANT**: Write modular, reusable code to optimize token usage and maintainability:
- Break down large pages into smaller, focused components
- Extract reusable UI elements into separate component files
- Keep pages concise by delegating logic to components and hooks
- Avoid pages that are thousands of lines long - this saves tokens and improves code quality

### UI-First Implementation Approach
**IMPORTANT**: When implementing new features or screens:
1. **Build the UI first** - Create the complete visual interface with all elements, styling, and layout
2. **Match existing design** - New designs should closely match the existing UI screens, pages, and components, unless otherwise stated by the user
3. **Then add functionality** - After the UI is in place, implement the business logic, state management, and backend integration
4. This approach ensures a clear separation of concerns and makes it easier to iterate on both design and functionality independently
