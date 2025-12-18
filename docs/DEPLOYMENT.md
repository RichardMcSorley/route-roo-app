# Route Roo - Deployment Guide

This guide covers the complete deployment process for Route Roo, from pre-deployment checks to app store submission and post-launch monitoring.

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Convex Backend Deployment](#convex-backend-deployment)
3. [Environment Configuration](#environment-configuration)
4. [Building with EAS](#building-with-eas)
5. [iOS Deployment](#ios-deployment)
6. [Android Deployment](#android-deployment)
7. [App Store Submission](#app-store-submission)
8. [Post-Launch Monitoring](#post-launch-monitoring)
9. [Rollback Procedures](#rollback-procedures)
10. [Troubleshooting](#troubleshooting)

---

## Pre-Deployment Checklist

### Code Quality

- [ ] All P0 (critical) bugs fixed
- [ ] All P1 (high priority) bugs fixed
- [ ] Code reviewed and approved
- [ ] TypeScript compilation passes with no errors
- [ ] ESLint passes with no errors
- [ ] All tests passing (unit, integration, E2E)
- [ ] Performance benchmarks met

### Testing

- [ ] Functional testing completed (see [TESTING_CHECKLIST.md](TESTING_CHECKLIST.md))
- [ ] Cross-platform testing on iOS and Android
- [ ] Tested on minimum 5 physical devices
- [ ] Performance testing completed
- [ ] Security audit completed
- [ ] Accessibility review completed

### Assets & Content

- [ ] App icons finalized (1024x1024 master, all sizes generated)
- [ ] Splash screen finalized
- [ ] Screenshots captured for all required device sizes
- [ ] App Store description written and reviewed
- [ ] Keywords researched and selected
- [ ] Privacy policy published and accessible
- [ ] Terms of service published and accessible
- [ ] Support email/system set up

### Configuration

- [ ] Bundle identifiers set correctly in `app.json`
- [ ] Version numbers updated (`version` and `buildNumber`/`versionCode`)
- [ ] Environment variables configured for production
- [ ] Google Maps API keys configured and restricted
- [ ] Google Maps billing account set up
- [ ] Clerk production environment configured
- [ ] Convex production deployment ready

### Accounts & Credentials

- [ ] Apple Developer account ($99/year)
- [ ] Google Play Developer account ($25 one-time)
- [ ] EAS account created
- [ ] Google Cloud account with billing enabled
- [ ] Clerk production project
- [ ] Convex production project

---

## Convex Backend Deployment

### 1. Production Environment Setup

1. **Create production project** (if not already created during development)
   ```bash
   npx convex dev
   ```
   - Select "Create a new project"
   - Choose a name: "route-planner-prod"

2. **Set production environment variables**
   - Go to [Convex Dashboard](https://dashboard.convex.dev)
   - Select your production project
   - Navigate to Settings → Environment Variables
   - Add the following:

   ```
   CLERK_JWT_ISSUER_DOMAIN=<your-clerk-domain>
   GOOGLE_MAPS_API_KEY=<your-google-maps-api-key>
   ```

### 2. Deploy Schema and Functions

1. **Review schema changes**
   ```bash
   # Check for schema changes
   git diff convex/schema.ts
   ```

2. **Deploy to production**
   ```bash
   npx convex deploy --prod
   ```

3. **Verify deployment**
   - Check Convex dashboard for successful deployment
   - Verify all functions are listed
   - Check logs for any errors

### 3. Run Data Migrations (if needed)

If you have data migrations:

```bash
# Run migration script
npx convex run --prod migrations/001_add_new_field.ts
```

### 4. Test Production Backend

```bash
# Test a query
npx convex run --prod routes:list
```

---

## Environment Configuration

### Production `.env.local`

Create a production environment file:

```env
# Clerk Authentication (Production)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx

# Convex Backend (Production)
EXPO_PUBLIC_CONVEX_URL=https://your-prod-project.convex.cloud

# Google Maps (Production)
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=xxxxx
EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY=xxxxx

# Environment
NODE_ENV=production
```

### EAS Secrets

Store sensitive variables in EAS:

```bash
# Set secrets
eas secret:create --scope project --name EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY --value pk_live_xxxxx
eas secret:create --scope project --name EXPO_PUBLIC_CONVEX_URL --value https://xxx.convex.cloud
eas secret:create --scope project --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY --value xxxxx
eas secret:create --scope project --name EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY --value xxxxx

# List secrets
eas secret:list
```

---

## Building with EAS

### 1. Install and Configure EAS CLI

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Login to your Expo account
eas login

# Configure EAS for your project
eas build:configure
```

### 2. Update EAS Configuration

Verify `eas.json`:

```json
{
  "cli": {
    "version": ">= 5.9.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "production": {
      "env": {
        "NODE_ENV": "production"
      },
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

### 3. Build for iOS

```bash
# Production build for iOS
eas build --platform ios --profile production

# Preview build (for TestFlight testing)
eas build --platform ios --profile preview
```

**Build process**:
1. EAS creates a build in the cloud
2. You'll receive a link to monitor progress
3. Build typically takes 10-20 minutes
4. Download IPA file when complete

### 4. Build for Android

```bash
# Production build for Android
eas build --platform android --profile production

# Preview build (for internal testing)
eas build --platform android --profile preview
```

**Build process**:
1. EAS creates APK or AAB (Android App Bundle)
2. Monitor build progress via link
3. Build typically takes 10-20 minutes
4. Download AAB file when complete

### 5. Build for Both Platforms

```bash
# Build both iOS and Android simultaneously
eas build --platform all --profile production
```

---

## iOS Deployment

### 1. Apple Developer Account Setup

1. **Enroll in Apple Developer Program**
   - Go to [developer.apple.com](https://developer.apple.com)
   - Enroll ($99/year)
   - Wait for approval (can take 24-48 hours)

2. **Create App ID**
   - Go to Certificates, Identifiers & Profiles
   - Create new App ID
   - Bundle ID: `co.mcsorley.routeplanner` (must match `app.json`)
   - Enable capabilities: Maps, Location

3. **Create App in App Store Connect**
   - Go to [App Store Connect](https://appstoreconnect.apple.com)
   - Click "My Apps" → "+"
   - Select "New App"
   - Platform: iOS
   - Name: Route Roo
   - Primary Language: English
   - Bundle ID: Select the one you created
   - SKU: `route-planner-001`

### 2. Prepare App Store Listing

1. **App Information**
   - Name: Route Roo
   - Subtitle: Optimize Your Delivery Routes
   - Category: Navigation or Business
   - Content Rights: Own or have rights to use

2. **Pricing and Availability**
   - Price: Free
   - Availability: All territories

3. **App Privacy**
   - Privacy Policy URL: https://yourwebsite.com/privacy
   - Add privacy details:
     - Location: Used for route planning and navigation
     - Contact Info: Email for account creation
     - User Content: Route and delivery data

4. **App Description**

```
Route Roo helps delivery drivers optimize their routes for maximum efficiency. Add stops, optimize your route, and track deliveries in real-time.

KEY FEATURES:
• Smart Route Optimization - Use Google's advanced routing to find the fastest route
• Multi-Stop Support - Add unlimited stops via search or GPS
• Real-Time Tracking - Mark deliveries as complete and track progress
• Native Navigation - Seamlessly integrate with Apple Maps or Google Maps
• Route History - Save and duplicate your favorite routes
• Offline Support - View routes even without internet

PERFECT FOR:
• Delivery drivers
• Courier services
• Small business owners
• Anyone needing efficient multi-stop routing

Download now and start optimizing your routes!
```

5. **Keywords**

```
route planner, delivery, optimization, navigation, multi-stop, routing, gps, maps, courier, driver
```

6. **Screenshots**

Required sizes:
- 6.7" (iPhone 14 Pro Max): 1290 x 2796
- 6.5" (iPhone 11 Pro Max): 1284 x 2778
- 5.5" (iPhone 8 Plus): 1242 x 2208
- 12.9" iPad Pro: 2048 x 2732

Capture:
1. Routes list screen
2. Route details with map
3. Optimized route with polyline
4. Active route delivery screen
5. Route completion screen

### 3. TestFlight Beta Testing

1. **Upload build**
   ```bash
   eas submit --platform ios --profile production
   ```

2. **Configure TestFlight**
   - Go to App Store Connect → TestFlight
   - Select your build
   - Add internal testers (up to 100)
   - Add external testers (up to 10,000)
   - Provide test information and feedback email

3. **Beta Testing Checklist**
   - [ ] Internal team tests for 1 week
   - [ ] External beta with 50+ testers for 2 weeks
   - [ ] Collect and address feedback
   - [ ] Fix critical bugs
   - [ ] Performance improvements based on feedback

### 4. Submit for Review

1. **Final Checks**
   - [ ] All required information filled
   - [ ] Screenshots uploaded
   - [ ] Privacy details added
   - [ ] Age rating completed
   - [ ] Export compliance answered

2. **Submit**
   - Click "Add for Review"
   - Select build from TestFlight
   - Review all information
   - Click "Submit for Review"

3. **App Review Process**
   - Initial review: 24-48 hours
   - If rejected: Address issues and resubmit
   - If approved: Choose release option (manual or automatic)

### 5. Release

- **Automatic**: App releases immediately upon approval
- **Manual**: You control when to release after approval

---

## Android Deployment

### 1. Google Play Console Setup

1. **Create Developer Account**
   - Go to [Google Play Console](https://play.google.com/console)
   - Pay $25 one-time registration fee
   - Complete account verification

2. **Create App**
   - Click "Create app"
   - Name: Route Roo
   - Default language: English
   - App or game: App
   - Free or paid: Free
   - Accept declarations

### 2. Prepare Play Store Listing

1. **Store Listing**

**App Details**:
- Name: Route Roo
- Short description (80 chars): Optimize delivery routes, track packages, navigate efficiently
- Full description:

```
Route Roo helps delivery drivers optimize their routes for maximum efficiency. Add stops, optimize your route, and track deliveries in real-time.

KEY FEATURES:
✓ Smart Route Optimization - Use Google's advanced routing to find the fastest route
✓ Multi-Stop Support - Add unlimited stops via search or GPS
✓ Real-Time Tracking - Mark deliveries as complete and track progress
✓ Native Navigation - Seamlessly integrate with Google Maps or Waze
✓ Route History - Save and duplicate your favorite routes
✓ Offline Support - View routes even without internet

PERFECT FOR:
→ Delivery drivers
→ Courier services
→ Small business owners
→ Anyone needing efficient multi-stop routing

Download now and start saving time and fuel!
```

2. **Graphics**

**App Icon**: 512 x 512 PNG

**Feature Graphic**: 1024 x 500

**Screenshots** (at least 2, max 8):
- Phone: 1080 x 1920 or higher
- 7" Tablet: 1200 x 1920
- 10" Tablet: 1600 x 2560

3. **Categorization**
- Category: Maps & Navigation
- Tags: delivery, route, optimization, navigation

4. **Contact Details**
- Email: rich@mcsorley.co
- Phone: (optional)
- Website: https://routeroo.mcsorley.co
- Privacy Policy: https://routeroo.mcsorley.co/privacy

### 3. Content Rating

1. **Complete Questionnaire**
   - Navigate to Content rating
   - Fill out IARC questionnaire
   - Answer questions about content
   - Submit

2. **Expected Rating**: Everyone

### 4. App Content

1. **Privacy Policy**
   - Add privacy policy URL

2. **Data Safety**
   - Location: Collected, required, used for app functionality
   - Personal info: Email, used for account
   - App activity: Routes and deliveries
   - Not shared with third parties
   - Data encrypted in transit
   - Users can request deletion

3. **Government Apps**: No

4. **Financial Features**: No

5. **Ads**: No

### 5. Internal Testing

1. **Create Internal Testing Release**
   - Go to Testing → Internal testing
   - Create new release
   - Upload AAB file
   ```bash
   eas submit --platform android --profile production
   ```

2. **Add Internal Testers**
   - Create email list
   - Add up to 100 internal testers

3. **Share Test Link**
   - Copy opt-in URL
   - Share with testers
   - Collect feedback for 1 week

### 6. Closed Testing (Optional)

1. **Create Closed Testing Track**
   - Similar to internal, but for larger group
   - Up to 100,000 testers
   - Useful for broader beta testing

### 7. Production Release

1. **Create Production Release**
   - Go to Production → Create new release
   - Upload AAB file (or promote from testing)
   - Add release notes:

```
Welcome to Route Roo v1.0!

New in this release:
• Smart route optimization for multi-stop deliveries
• Real-time GPS tracking and navigation
• Support for Apple Maps, Google Maps, and Waze
• Delivery status tracking
• Route history and duplication
• Dark mode support

We're excited to help you optimize your delivery routes!
```

2. **Set Rollout Percentage**
   - Start with 10% rollout
   - Monitor for issues
   - Increase to 25%, 50%, 100% over days/weeks

3. **Countries**
   - Select all countries or specific markets

4. **Review and Rollout**
   - Review all settings
   - Click "Start rollout to Production"

### 8. Review Process

- **Initial review**: 3-7 days (first submission)
- **Updates**: Usually 1-3 days
- Monitor email for review updates
- Address any issues promptly

---

## App Store Submission

### Complete Submission Checklist

#### Pre-Submission
- [ ] Convex backend deployed to production
- [ ] All environment variables configured
- [ ] Google Maps API keys set up with billing
- [ ] App tested on production backend
- [ ] All critical bugs fixed
- [ ] Performance tested and optimized
- [ ] Screenshots captured
- [ ] Store listings written

#### iOS Submission
- [ ] Apple Developer account active
- [ ] App ID created
- [ ] App created in App Store Connect
- [ ] Build uploaded via EAS
- [ ] TestFlight testing completed
- [ ] Store listing complete
- [ ] Privacy details added
- [ ] Submitted for review

#### Android Submission
- [ ] Google Play Console account created
- [ ] App created in Play Console
- [ ] Build uploaded via EAS
- [ ] Internal testing completed
- [ ] Store listing complete
- [ ] Content rating received
- [ ] Data safety form completed
- [ ] Submitted for review

---

## Post-Launch Monitoring

### 1. Set Up Analytics (Optional)

**Recommended Tools**:
- Segment or Mixpanel for user analytics
- Sentry for error tracking
- Firebase Analytics (free)

**Key Metrics to Track**:
- Daily Active Users (DAU)
- Monthly Active Users (MAU)
- Routes created per user
- Optimization success rate
- Delivery completion rate
- App crash rate
- User retention (Day 1, 7, 30)
- Session duration
- Feature usage

### 2. Monitor App Store Metrics

**iOS (App Store Connect)**:
- Downloads and installations
- App units (downloads)
- Proceeds (if paid)
- Crashes and energy reports
- User reviews and ratings

**Android (Play Console)**:
- Install statistics
- Crash reports
- ANR (App Not Responding) reports
- User reviews and ratings

### 3. Error Monitoring

Set up Sentry (recommended):

```bash
npm install @sentry/react-native
```

Configure in `app/_layout.tsx`:

```typescript
import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: 'your-sentry-dsn',
  environment: 'production',
});
```

### 4. User Feedback

- Monitor app store reviews daily
- Respond to reviews (both positive and negative)
- Set up support email
- Create feedback form in app
- Track feature requests

### 5. Performance Monitoring

Monitor:
- App launch time
- Route optimization time
- API response times
- Memory usage
- Battery consumption

### 6. Backend Monitoring

**Convex Dashboard**:
- Function execution times
- Database query performance
- Error rates
- Usage quotas

**Google Maps API**:
- API usage and quotas
- Costs and billing
- Error rates

---

## Rollback Procedures

### If Critical Bug Discovered Post-Launch

#### Immediate Actions

1. **Assess Severity**
   - Is the app unusable?
   - Is user data at risk?
   - How many users affected?

2. **Quick Fix vs. Rollback**
   - Can fix be deployed quickly (< 4 hours)?
   - If yes, proceed with hotfix
   - If no, consider rollback

#### Hotfix Procedure

```bash
# 1. Create hotfix branch
git checkout -b hotfix/critical-bug-fix

# 2. Fix the bug
# ... make changes ...

# 3. Test thoroughly
npm run dev
# Test on both iOS and Android

# 4. Update version (patch bump)
# app.json: 1.0.0 → 1.0.1

# 5. Commit and deploy backend if needed
npx convex deploy --prod

# 6. Build new version
eas build --platform all --profile production

# 7. Submit expedited review
# iOS: Request expedited review in App Store Connect
# Android: Regular submission (usually faster)

# 8. Merge hotfix
git checkout main
git merge hotfix/critical-bug-fix
git push origin main
```

#### Rollback Procedure

**Backend Rollback** (Convex):
```bash
# View deployment history
npx convex deployments --prod

# Rollback to previous deployment
npx convex rollback --prod <deployment-id>
```

**App Rollback**:
- **iOS**: Cannot rollback, must submit update
- **Android**: Can halt rollout or reduce percentage
  - Go to Play Console
  - Pause rollout
  - Or reduce percentage to 0%

### Communication Plan

1. **Internal Team**
   - Notify team immediately
   - Create incident channel
   - Assign roles and responsibilities

2. **Users**
   - Post status update on social media
   - Update app store description with known issues
   - Send push notification if critical

3. **Support**
   - Prepare canned responses for support team
   - Update FAQ with known issues
   - Monitor support channels closely

---

## Troubleshooting

### Build Failures

**EAS build fails**:
```bash
# Check build logs
eas build:list

# View specific build logs
eas build:view <build-id>

# Common issues:
# - Missing credentials: Run `eas credentials`
# - Invalid app.json: Validate JSON syntax
# - Dependency conflicts: Clear node_modules and reinstall
```

**TypeScript errors**:
```bash
# Run type check locally first
npx tsc --noEmit

# Fix all type errors before building
```

### Submission Rejected

**iOS Rejection Reasons**:
- **Guideline 2.1**: App crashes or has bugs
  - Fix bugs and resubmit
- **Guideline 2.3.3**: Inaccurate metadata
  - Update screenshots/description to match app
- **Guideline 5.1.1**: Privacy issues
  - Add/update privacy policy
  - Update data usage descriptions

**Android Rejection Reasons**:
- **Malware**: False positive from security scan
  - Request manual review
- **Privacy Policy**: Missing or incorrect
  - Add valid privacy policy URL
- **Metadata**: Misleading screenshots/description
  - Update to accurately represent app

### Production Issues

**Backend errors**:
```bash
# Check Convex logs
npx convex logs --prod

# Monitor in real-time
npx convex logs --prod --watch
```

**API quota exceeded**:
- Check Google Cloud Console billing
- Increase quotas if needed
- Optimize API usage

**High crash rate**:
- Check Sentry for stack traces
- Review recent code changes
- Deploy hotfix ASAP

---

## Deployment Workflow Summary

```
1. Pre-Deployment Checks ✓
   ↓
2. Deploy Convex Backend ✓
   ↓
3. Configure Environment ✓
   ↓
4. Build with EAS ✓
   ↓
5. Internal Testing ✓
   ↓
6. Submit to Stores ✓
   ↓
7. App Review (3-7 days)
   ↓
8. Launch! 🎉
   ↓
9. Monitor & Iterate
```

---

## Useful Commands Reference

```bash
# Convex
npx convex deploy --prod
npx convex logs --prod --watch
npx convex rollback --prod <deployment-id>

# EAS Build
eas build --platform ios --profile production
eas build --platform android --profile production
eas build --platform all --profile production

# EAS Submit
eas submit --platform ios
eas submit --platform android
eas submit --platform all

# EAS Credentials
eas credentials
eas secret:list
eas secret:create --scope project --name KEY --value value

# Version Management
eas build:version:set --platform ios
eas build:version:set --platform android

# Build Management
eas build:list
eas build:view <build-id>
eas build:cancel <build-id>
```

---

## Resources

- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [App Store Connect](https://appstoreconnect.apple.com)
- [Google Play Console](https://play.google.com/console)
- [Convex Dashboard](https://dashboard.convex.dev)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Policy Center](https://play.google.com/about/developer-content-policy/)

---

**Good luck with your deployment! 🚀**
