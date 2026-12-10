export const environment = {
  production: true,
  backendUrl:
    (window as any).__BADMINTONHUB_CONFIG__?.backendUrl ||
    'https://api-badminton.quangvinh.me',
  apiBaseUrl:
    (window as any).__BADMINTONHUB_CONFIG__?.apiBaseUrl ||
    'https://api-badminton.quangvinh.me/api/v1',
  useMockApi: false,
};
