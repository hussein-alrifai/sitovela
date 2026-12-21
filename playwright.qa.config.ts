import {defineConfig,devices} from "@playwright/test";
export default defineConfig({
 testDir:"./tests/qa-live",testMatch:"**/*.spec.ts",workers:1,reporter:"list",outputDir:"test-results-qa-live",
 use:{trace:"retain-on-failure",...devices["Desktop Chrome"],baseURL:"http://127.0.0.1:3110",launchOptions:process.env.PLAYWRIGHT_CHROMIUM_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH}:{}},
 webServer:[
  {command:"node tests/auth-live/mock-provider.mjs",url:"http://127.0.0.1:3111/health",reuseExistingServer:false,timeout:60000},
  {command:"npm start -- --hostname 127.0.0.1 --port 3110",url:"http://127.0.0.1:3110/api/health",reuseExistingServer:false,env:{VERCEL_GIT_COMMIT_SHA:"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",VERCEL_DEPLOYMENT_ID:"dpl_FictionalQaTest1234",AUTH_MODE:"live",AUTH_EMAIL_CONFIRMATION_READY:"true",AUTH_ALLOWED_ORIGIN:"http://127.0.0.1:3110",AUTH_PRIVACY_URL:"http://127.0.0.1:3110/about",SUPABASE_URL:"http://127.0.0.1:3111",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fictional_test_only",LEAD_INTAKE_MODE:"demo",WORKSPACE_MODE:"live",ADMIN_MODE:"live",OPERATIONS_MODE:"live",PUBLIC_BOOKING_MODE:"test",GROWTH_MODE:"live",RELEASE_MODE:"live",PUBLIC_CHECKOUT_MODE:"test",ANALYTICS_MODE:"aggregate",BUILDER_MODE:"live",PUBLISH_MODE:"live",MEDIA_MODE:"live",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_fictional_test_only"}}
 ]
});
