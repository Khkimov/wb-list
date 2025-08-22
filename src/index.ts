import dotenv from 'dotenv';
import cron from 'node-cron';
import { WBService } from './services/wbService';
import { GoogleSheetsService } from './services/googleSheetsService';
import { db } from './config/database';

dotenv.config();

class App {
  private wbService: WBService;
  private googleSheetsService: GoogleSheetsService;
  private sheetIds: string[];

  constructor() {
    // Инициализация сервисов
    this.wbService = new WBService(process.env.WB_API_TOKEN!);
    this.googleSheetsService = new GoogleSheetsService(
      process.env.GOOGLE_CREDENTIALS_PATH || './config/google-credentials.json'
    );
    this.sheetIds = (process.env.GOOGLE_SHEET_IDS || '').split(',').filter(Boolean);
  }

  async start() {
    try {
      console.log('🚀 Запуск сервиса WB тарифов...');
      
      await this.checkDatabase();
      
      await this.runMigrations();
      
      await this.fetchAndSaveTariffs();
      
      await this.updateGoogleSheets();
      
      this.setupCronJobs();
      
      console.log('✅ Сервис успешно запущен');
    } catch (error) {
      console.error('❌ Ошибка запуска сервиса:', error);
      process.exit(1);
    }
  }

  private async checkDatabase() {
    try {
      await db.raw('SELECT 1');
      console.log('✅ Подключение к БД установлено');
    } catch (error) {
      console.error('❌ Ошибка подключения к БД:', error);
      throw error;
    }
  }

  private async runMigrations() {
    try {
      await db.migrate.latest();
      console.log('✅ Миграции выполнены');
    } catch (error) {
      console.error('❌ Ошибка выполнения миграций:', error);
      throw error;
    }
  }

  private async fetchAndSaveTariffs() {
    try {
      console.log('📥 Получение тарифов WB...');
      const tariffs = await this.wbService.fetchTariffs();
      await this.wbService.saveTariffs(tariffs);
      console.log('✅ Тарифы сохранены в БД');
    } catch (error) {
      console.error('❌ Ошибка получения/сохранения тарифов:', error);
    }
  }

  private async updateGoogleSheets() {
    try {
      if (this.sheetIds.length === 0) {
        console.log('⚠️  Не указаны ID Google таблиц');
        return;
      }

      console.log('📊 Обновление Google таблиц...');
      const tariffs = await this.wbService.getLatestTariffs();
      
      if (!tariffs) {
        console.log('⚠️  Нет данных для обновления таблиц');
        return;
      }

      await this.googleSheetsService.updateMultipleSheets(this.sheetIds, tariffs);
      console.log('✅ Google таблицы обновлены');
    } catch (error) {
      console.error('❌ Ошибка обновления Google таблиц:', error);
    }
  }

  private setupCronJobs() {
    // Ежечасное получение тарифов WB
    const fetchSchedule = process.env.FETCH_CRON_SCHEDULE || '0 * * * *';
    cron.schedule(fetchSchedule, () => {
      console.log('⏰ Запуск ежечасного получения тарифов');
      this.fetchAndSaveTariffs();
    });

    // Обновление Google таблиц каждые 2 часа
    const sheetsSchedule = process.env.SHEETS_UPDATE_CRON_SCHEDULE || '0 */2 * * *';
    cron.schedule(sheetsSchedule, () => {
      console.log('⏰ Запуск обновления Google таблиц');
      this.updateGoogleSheets();
    });

    console.log(`⏰ Cron задачи настроены:`);
    console.log(`   - Получение тарифов: ${fetchSchedule}`);
    console.log(`   - Обновление таблиц: ${sheetsSchedule}`);
  }

  async shutdown() {
    console.log('🛑 Завершение работы сервиса...');
    await db.destroy();
    console.log('✅ Сервис остановлен');
  }
}

// Обработка сигналов завершения
const app = new App();

process.on('SIGINT', async () => {
  await app.shutdown();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await app.shutdown();
  process.exit(0);
});

// Запуск приложения
app.start();
