export type RootStackParamList = {
  Home: undefined;
  Login: { role: 'vendor' | 'customer' };
  CustomerTabs: undefined;
  VendorTabs: undefined;
  VendorOrders: undefined;
  AddMoney: undefined;
  PaymentVerification: { orderId: string; amount: string };
  Pay: {
    mode?: 'addfunds';
    amount?: string;
    io?: string;
    orderId?: string;
  };
};

export type CustomerTabParamList = {
  CustomerHome: undefined;
  CustomerCart: undefined;
  CustomerOrders: undefined;
  CustomerHistory: undefined;
  CustomerSettings: undefined;
};

export type VendorTabParamList = {
  VendorHome: undefined;
  VendorPayments: undefined;
  VendorSettings: undefined;
};
