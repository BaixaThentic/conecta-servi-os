export type RootStackParamList = {
  Welcome: undefined;
  Register: { isProvider: boolean };
  Home: undefined;
  Results: { categoryId?: number; neighborhoodId?: number };
  ProviderProfile: { providerId: string };
  RequestForm: { providerId: string };
  MyRequests: undefined;
  RequestDetail: { requestId: string };
  MyProfile: undefined;
  SafetyTips: undefined;
  Login: undefined;
};
