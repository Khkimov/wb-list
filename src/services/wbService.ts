import axios from 'axios';
import { db } from '../config/database';
import { WBTariff, TariffRecord } from '../types';

export class WBService {
  private apiToken: string;
  private apiUrl = 'https://common-api.wildberries.ru/api/v1/tariffs/box';

  constructor(apiToken: string) {
    this.apiToken = apiToken;
  }

  async fetchTariffs(): Promise<WBTariff[]> {
    try {
      const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const response = await axios.get(this.apiUrl, {
        headers: {
          'Authorization': `Bearer ${this.apiToken}`
        },
        params: {
          date: date
        }
      });
      
      console.log('Ответ от WB API:', JSON.stringify(response.data, null, 2));
      
      // WB API возвращает данные в response.data.warehouseList
      const data = response.data;
      if (data && data.response && data.response.data && Array.isArray(data.response.data.warehouseList)) {
        return data.response.data.warehouseList;
      } else if (Array.isArray(data)) {
        return data;
      } else if (data && Array.isArray(data.response)) {
        return data.response;
      } else if (data && Array.isArray(data.data)) {
        return data.data;
      } else {
        console.error('Неожиданный формат ответа WB API:', data);
        return [];
      }
    } catch (error) {
      console.error('Ошибка получения тарифов WB:', error);
      throw error;
    }
  }

  async saveTariffs(tariffs: WBTariff[]): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    
    try {
      if (!Array.isArray(tariffs) || tariffs.length === 0) {
        console.log('Нет данных для сохранения');
        return;
      }

      // Сортируем по коэффициенту (boxDeliveryCoefExpr)
      const sortedTariffs = tariffs.sort((a, b) => {
        const coeffA = parseFloat(a.boxDeliveryCoefExpr.replace(',', '.')) || 0;
        const coeffB = parseFloat(b.boxDeliveryCoefExpr.replace(',', '.')) || 0;
        return coeffA - coeffB;
      });

      await db('tariffs')
        .insert({
          date: today,
          data: JSON.stringify(sortedTariffs),
          updated_at: new Date()
        })
        .onConflict('date')
        .merge({
          data: JSON.stringify(sortedTariffs),
          updated_at: new Date()
        });

      console.log(`Тарифы за ${today} обновлены`);
    } catch (error) {
      console.error('Ошибка сохранения тарифов:', error);
      throw error;
    }
  }

  async getTariffsForDate(date: string): Promise<WBTariff[] | null> {
    try {
      const result = await db('tariffs').where('date', date).first();
      
      if (!result) return null;
      
      const data = typeof result.data === 'string' ? JSON.parse(result.data) : result.data;
      return data;
    } catch (error) {
      console.error('Ошибка получения тарифов из БД:', error);
      throw error;
    }
  }

  async getLatestTariffs(): Promise<WBTariff[] | null> {
    try {
      const result = await db('tariffs')
        .orderBy('date', 'desc')
        .first();
      
      if (!result) return null;
      
      const data = typeof result.data === 'string' ? JSON.parse(result.data) : result.data;
      return data;
    } catch (error) {
      console.error('Ошибка получения последних тарифов:', error);
      throw error;
    }
  }
}
