import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Pots: undefined;
  NewPot: undefined;
  Ledger: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  PotDetail: { potId: string };
};
