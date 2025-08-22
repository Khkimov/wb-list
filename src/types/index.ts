export interface WBTariff {
  warehouseName: string;
  boxDeliveryCoefExpr: string;
  boxDeliveryBase: string;
  boxDeliveryLiter: string;
  boxStorageBase: string;
  boxStorageLiter: string;
  geoName: string;
}

export interface TariffRecord {
  id?: number;
  date: string;
  data: WBTariff[];
  created_at?: Date;
  updated_at?: Date;
}

export interface GoogleSheetsConfig {
  credentialsPath: string;
  sheetIds: string[];
}
