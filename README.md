# Study Guardian (core version)

## Run
1. Install Node.js 22.18 or newer.
2. In this folder: `npm install`, then `npm run dev`.
3. Open the address shown (usually http://localhost:5173) and press Start.

`npm test` checks the reminder rules. Internet is needed to download the detection models. Video stays in the browser.

## Deploy
Push this folder to a new GitHub repository. In the AWS Amplify console choose "Deploy an app", pick GitHub and the repository. It reads `amplify.yml`. Check Amplify Hosting pricing first; charges can apply beyond the free tier.

## Project
`src/main.tsx` screens, `src/vision.ts` camera models, `src/detect.ts` timing and priority. No environment variables or AWS keys are needed yet.

## Not built yet
Accounts and guest transfer, cloud sync, account deletion, admin dashboard, notifications and email, PDF reports, charts, weekly goals, streaks, achievements, PWA/offline, settings, hand-landmark phone holding, Tailwind, Lucide, sidebar.

## Limits
- The model has no tablet class. TensorFlow.js is not used.
- Background tabs slow detection.
- Eye, head and device accuracy is untested on real hardware.
"# Study-Gardian" 
