# Route Roo - Smart Delivery Route Optimization

A powerful mobile application for delivery drivers and logistics professionals to optimize multi-stop routes, track deliveries in real-time, and maximize efficiency. Built with Expo, React Native, Convex backend, and integrated with Google Maps for advanced route optimization.

## Features

### Core Features
- 🗺️ **Smart Route Optimization** - Leverage Google's routing algorithms to find the most efficient delivery routes
- 📍 **Multi-Stop Management** - Add unlimited stops via address search, GPS location, or map pins
- 🚚 **Real-Time Delivery Tracking** - Track progress, mark deliveries complete, and handle failures
- 🧭 **Native Navigation Integration** - Seamlessly connect with Apple Maps, Google Maps, or Waze
- 📊 **Route Analytics** - View detailed statistics including distance, duration, and completion rates
- 🔄 **Route Duplication** - Save and reuse recurring routes for regular delivery schedules

### Advanced Features
- 🎯 **Custom Start/End Points** - Set custom route origins and destinations
- 🔁 **Return to Start** - Optimize round-trip routes automatically
- 🚗 **Vehicle Type Support** - Optimize for car, truck, bike, or walking
- 📱 **Cross-Platform Sync** - Real-time synchronization across all your devices
- 🌙 **Dark Mode** - Full dark mode support for night deliveries
- 🔐 **Secure Authentication** - Email/password and Google OAuth with Clerk
- 💾 **Offline Viewing** - View optimized routes even without internet connection

## Tech Stack

### Frontend
- **Framework**: Expo SDK 53
- **Language**: TypeScript 5.8
- **UI**: React Native 0.79
- **Navigation**: Expo Router (file-based routing)
- **Maps**: React Native Maps with Google Maps
- **Icons**: Lucide React Native
- **State Management**: React hooks and Context API

### Backend
- **Database**: Convex (serverless, real-time)
- **Authentication**: Clerk
- **API Integration**: Google Maps Directions API, Places API, Geocoding API
- **Real-time Sync**: Convex real-time subscriptions

### Services
- **Maps & Routing**: Google Maps Platform
- **Authentication**: Clerk
- **Backend**: Convex
- **Build & Deploy**: Expo Application Services (EAS)

## Quick Start

### Prerequisites

- Node.js 18 or higher
- npm or yarn package manager
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac only) or Android Emulator
- Google Maps API key (with Directions, Places, and Geocoding APIs enabled)
- Clerk account (for authentication)
- Convex account (for backend)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd route-roo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```

4. **Configure your services** (see detailed setup below)

5. **Initialize Convex backend**
   ```bash
   npx convex dev
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

## Detailed Setup Instructions

### 1. Google Maps Platform Setup

1. **Create a Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project or select existing

2. **Enable Required APIs**
   - Directions API
   - Places API
   - Geocoding API
   - Maps SDK for iOS
   - Maps SDK for Android

3. **Create API Keys**
   - Create API key for general use
   - Create iOS-specific API key (restrict to iOS apps)
   - Restrict keys to your bundle IDs for security

4. **Add to `.env.local`**
   ```env
   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
   EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY=your_ios_api_key_here
   ```

### 2. Clerk Authentication Setup

1. **Sign up at [clerk.com](https://clerk.com)**
2. **Create new application**
   - Select "Expo" framework
   - Choose authentication methods (Email, Google, etc.)

3. **Configure JWT Template** (CRITICAL)
   - Go to Configure → JWT Templates
   - Click "+ New template"
   - Select "Convex" from the list
   - Name: `convex` (exact name required)
   - Click Create

4. **Get API Keys**
   - Go to API Keys tab
   - Copy Publishable key
   - Note Frontend API URL

5. **Add to `.env.local`**
   ```env
   EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
   ```

### 3. Convex Backend Setup

1. **Sign up at [convex.dev](https://convex.dev)**
2. **Create new project**
3. **Set environment variable in Convex dashboard**
   - Go to Settings → Environment Variables
   - Add: `CLERK_JWT_ISSUER_DOMAIN`
   - Value: Your Clerk Frontend API URL

4. **Initialize locally**
   ```bash
   npx convex dev
   ```
   - Select your project
   - This auto-fills `EXPO_PUBLIC_CONVEX_URL` in `.env.local`

5. **Deploy functions**
   ```bash
   npx convex deploy
   ```

### Complete `.env.local` Example

```env
# Clerk Authentication
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx

# Convex Backend
EXPO_PUBLIC_CONVEX_URL=https://xxx.convex.cloud

# Google Maps
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=xxx
EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY=xxx
```

## Project Structure

```
route-roo/
├── app/                          # Expo Router file-based routing
│   ├── (auth)/                  # Authentication flow
│   │   ├── sign-in.tsx         # Sign in screen
│   │   └── sign-up.tsx         # Sign up screen
│   ├── (tabs)/                 # Main tab navigation
│   │   ├── _layout.tsx         # Tab layout
│   │   ├── index.tsx           # Routes list (home)
│   │   ├── active-route.tsx    # Active delivery tracking
│   │   └── settings.tsx        # Settings & preferences
│   ├── providers/              # React Context providers
│   │   ├── AuthProvider.tsx   # Clerk authentication
│   │   └── ConvexProvider.tsx # Convex backend
│   └── _layout.tsx            # Root layout
├── components/                 # Reusable UI components
│   ├── RouteCard.tsx          # Route list item
│   ├── RouteMap.tsx           # Map display with polyline
│   ├── StopCard.tsx           # Stop list item
│   ├── StopsList.tsx          # Stops list container
│   ├── AddStopSearch.tsx      # Stop search/add interface
│   └── FilterTabs.tsx         # Route filter tabs
├── convex/                    # Backend (Convex)
│   ├── schema.ts             # Database schema definition
│   ├── routes.ts             # Route CRUD operations
│   ├── stops.ts              # Stop management
│   ├── users.ts              # User management
│   └── auth.config.ts        # Clerk integration
├── hooks/                     # Custom React hooks
│   ├── useLocation.ts        # GPS location hook
│   └── useFrameworkReady.ts  # Framework initialization
├── utils/                     # Utility functions
│   ├── maps.ts               # Google Maps API helpers
│   └── navigation.ts         # Navigation helpers
├── docs/                      # Documentation
│   ├── USER_GUIDE.md         # User documentation
│   ├── DEPLOYMENT.md         # Deployment guide
│   ├── TESTING_CHECKLIST.md  # Testing checklist
│   ├── PRIVACY_POLICY.md     # Privacy policy
│   └── TERMS_OF_SERVICE.md   # Terms of service
├── .claude/                   # Claude Code configuration
│   ├── agents/               # Custom agents
│   └── plans/                # Implementation plans
├── app.json                  # Expo configuration
├── eas.json                  # EAS Build configuration
├── package.json              # Dependencies
└── tsconfig.json             # TypeScript config
```

## Database Schema

### Routes Table
```typescript
{
  _id: Id<"routes">,
  userId: string,
  name: string,
  description?: string,
  status: "pending" | "active" | "completed" | "archived",
  isOptimized: boolean,
  totalDistance?: number,
  totalDuration?: number,
  polyline?: string,
  createdAt: number,
  completedAt?: number
}
```

### Stops Table
```typescript
{
  _id: Id<"stops">,
  routeId: Id<"routes">,
  userId: string,
  address: string,
  location: { lat: number, lng: number },
  name?: string,
  packageCount: number,
  notes?: string,
  order: number,
  status: "pending" | "delivered" | "failed",
  deliveredAt?: number,
  createdAt: number
}
```

### Users Table
```typescript
{
  _id: Id<"users">,
  clerkId: string,
  email?: string,
  name?: string,
  preferences?: {
    navigationApp: "apple" | "google" | "waze",
    vehicleType: "car" | "truck" | "bike" | "walking",
    darkMode: boolean
  }
}
```

## Available Scripts

```bash
# Development
npm run dev              # Start Expo development server
npm run start            # Same as dev
npm run ios             # Start on iOS simulator
npm run android         # Start on Android emulator
npm run web             # Start web version

# Convex Backend
npx convex dev          # Start Convex development server
npx convex deploy       # Deploy to production

# Code Quality
npm run lint            # Run ESLint
npm run type-check      # Run TypeScript compiler check

# Building
npm run build:web       # Build for web platform
eas build --platform ios        # Build for iOS
eas build --platform android    # Build for Android
eas build --platform all        # Build for both platforms

# Deployment
eas submit --platform ios       # Submit to App Store
eas submit --platform android   # Submit to Google Play
```

## Key Features Implementation

### Route Optimization
- Uses Google Directions API with waypoint optimization
- Calculates optimal stop order based on distance and traffic
- Supports custom start/end locations and return-to-start
- Handles up to 100 stops per route

### Real-Time Tracking
- GPS location tracking during active routes
- Live progress updates across all devices
- Delivery status updates (delivered, failed, pending)
- Route completion statistics

### Navigation Integration
- Opens native maps app (Apple Maps, Google Maps, Waze)
- Turn-by-turn navigation for each stop
- User preference for default navigation app

### Data Synchronization
- Real-time sync via Convex subscriptions
- Optimistic updates for instant UI feedback
- Conflict resolution for concurrent edits
- Offline viewing of cached routes

## Security & Privacy

### Authentication
- JWT-based authentication with Clerk
- Secure token storage using Expo SecureStore
- OAuth support (Google, Apple)
- Session management and refresh tokens

### Data Security
- Row-level security in Convex (users only see their own data)
- HTTPS for all API communications
- Environment variables for sensitive keys
- No API keys in client code

### Privacy
- Location data only collected with permission
- Data never shared with third parties
- GDPR-compliant data export and deletion
- See [docs/PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md) for details

## Testing

See [docs/TESTING_CHECKLIST.md](docs/TESTING_CHECKLIST.md) for comprehensive testing guide.

```bash
# Run tests (when implemented)
npm test              # Run all tests
npm run test:unit     # Run unit tests
npm run test:e2e      # Run end-to-end tests
```

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for complete deployment instructions.

### Quick Deploy

1. **Deploy Convex backend**
   ```bash
   npx convex deploy
   ```

2. **Build app with EAS**
   ```bash
   eas build --platform all --profile production
   ```

3. **Submit to stores**
   ```bash
   eas submit --platform all
   ```

## Performance Optimization

- Lazy loading for routes and stops
- Image optimization and caching
- Debounced search inputs
- Memoized map components
- Efficient polyline rendering
- Background location updates optimization

## Troubleshooting

### Common Issues

**Maps not loading**
- Check Google Maps API keys in `.env.local`
- Verify APIs are enabled in Google Cloud Console
- Check bundle IDs match in app.json and Google Cloud

**Authentication failing**
- Verify Clerk JWT template named "convex"
- Check CLERK_JWT_ISSUER_DOMAIN in Convex dashboard
- Ensure publishable key is correct

**Route optimization errors**
- Verify internet connection
- Check Google Maps API quota
- Ensure minimum 2 stops in route
- Verify all addresses have valid coordinates

## Contributing

We welcome contributions! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Follow the existing code style and conventions
4. Write tests for new features
5. Update documentation as needed
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

### Development Guidelines

- Follow TypeScript strict mode
- Use functional components with hooks
- Follow the existing file structure
- Write clear, descriptive commit messages
- Keep components modular and reusable
- Add comments for complex logic

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support & Documentation

### Documentation
- [User Guide](docs/USER_GUIDE.md) - Complete user documentation
- [Deployment Guide](docs/DEPLOYMENT.md) - Deployment instructions
- [Testing Checklist](docs/TESTING_CHECKLIST.md) - Comprehensive testing guide

### Resources
- [Expo Documentation](https://docs.expo.dev)
- [React Native Documentation](https://reactnative.dev)
- [Convex Documentation](https://docs.convex.dev)
- [Clerk Documentation](https://clerk.com/docs)
- [Google Maps Platform](https://developers.google.com/maps)

### Getting Help
- Open an issue on GitHub
- Check existing issues and discussions
- Review documentation and guides
- Contact support at rich@mcsorley.co

## Roadmap

### Version 1.1 (Q1 2024)
- Time window constraints for deliveries
- Multiple route optimization
- Driver teams and dispatch management
- Analytics dashboard

### Version 1.2 (Q2 2024)
- Offline route optimization
- Voice-guided delivery instructions
- Photo proof of delivery
- Customer signature capture

### Version 2.0 (Q3 2024)
- Fleet management features
- Real-time driver tracking for dispatchers
- Automated routing based on schedules
- Advanced analytics and reporting

## Acknowledgments

- Built with [Expo](https://expo.dev)
- Backend powered by [Convex](https://convex.dev)
- Authentication by [Clerk](https://clerk.com)
- Maps by [Google Maps Platform](https://developers.google.com/maps)
- Icons from [Lucide](https://lucide.dev)

---

**Made with ❤️ for delivery drivers and logistics professionals**