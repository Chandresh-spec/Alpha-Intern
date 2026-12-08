export const env = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "Alpha Intern",
  apiBaseUrl:
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1",
  useMockApi: process.env.NEXT_PUBLIC_USE_MOCK_API !== "false",
} as const;
