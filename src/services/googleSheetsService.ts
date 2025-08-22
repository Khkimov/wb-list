import { google } from 'googleapis';
import { WBTariff } from '../types';

export class GoogleSheetsService {
  private sheets: any;
  private auth: any;

  constructor(credentialsPath: string) {
    this.initializeAuth(credentialsPath);
  }

  private async initializeAuth(credentialsPath: string) {
    try {
      this.auth = new google.auth.GoogleAuth({
        keyFile: credentialsPath,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });
      this.sheets = google.sheets({ version: 'v4', auth: this.auth });
    } catch (error) {
      console.error('Ошибка инициализации Google Sheets API:', error);
      throw error;
    }
  }

  async updateSheet(sheetId: string, tariffs: WBTariff[]): Promise<void> {
    try {
      // Подготавливаем данные для таблицы
      const headers = [
        'Склад',
        'Регион',
        'Коэффициент',
        'Базовая доставка',
        'Доставка за литр',
        'Базовое хранение',
        'Хранение за литр'
      ];

      const rows = tariffs.map(tariff => [
        tariff.warehouseName,
        tariff.geoName,
        tariff.boxDeliveryCoefExpr,
        tariff.boxDeliveryBase,
        tariff.boxDeliveryLiter,
        tariff.boxStorageBase,
        tariff.boxStorageLiter
      ]);

      const values = [headers, ...rows];

      // Очищаем лист stocks_coefs и записываем новые данные
      await this.sheets.spreadsheets.values.clear({
        spreadsheetId: sheetId,
        range: 'stocks_coefs!A:G'
      });

      await this.sheets.spreadsheets.values.update({
        spreadsheetId: sheetId,
        range: 'stocks_coefs!A1',
        valueInputOption: 'RAW',
        resource: {
          values: values
        }
      });

      console.log(`✅ Таблица ${sheetId} обновлена (${tariffs.length} записей)`);
    } catch (error) {
      console.error(`Ошибка обновления таблицы ${sheetId}:`, error);
      throw error;
    }
  }

  async updateMultipleSheets(sheetIds: string[], tariffs: WBTariff[]): Promise<void> {
    const updatePromises = sheetIds.map(sheetId => 
      this.updateSheet(sheetId, tariffs)
    );

    try {
      await Promise.all(updatePromises);
      console.log('Все таблицы обновлены');
    } catch (error) {
      console.error('Ошибка обновления таблиц:', error);
      throw error;
    }
  }
}