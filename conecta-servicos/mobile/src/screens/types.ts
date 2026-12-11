export type TabParamList = {
  Inicio: undefined;
  Pedidos: undefined;
  Avisos: undefined;
  Perfil: undefined;
};

export type RootStackParamList = {
  Welcome: undefined;
  Register: { isProvider: boolean };
  Login: undefined;
  Main: { tab?: keyof TabParamList } | undefined;
  Results: { categoryId?: number; neighborhoodId?: number };
  ProviderProfile: { providerId: string };
  RequestForm: { providerId: string };
  RequestDetail: { requestId: string };
  MyProfile: undefined;
  EditProfile: undefined;
  SafetyTips: undefined;
};