import express from 'express'; // Импорт фреймворка Express
import client from 'prom-client'; // Импорт клиента Prometheus для Node.js
import axios from 'axios'; // Импорт HTTP-клиента

const app = express(); // Создание экземпляра Express приложения
const PORT = 8000; // Порт, на котором будет работать сервер метрик

// Настройки Prometheus
const collectDefaultMetrics = client.collectDefaultMetrics; // Получение функции сбора стандартных метрик
collectDefaultMetrics(); // Запуск сбора стандартных метрик Node.js (CPU, память и т.д.)

// Пример пользовательской метрики
const flaskUpMetric = new client.Gauge({ // Создание кастомной метрики типа Gauge
  name: 'flask_service_up', // Имя метрики
  help: 'Flask service availability (1=up, 0=down)' // Описание метрики
});

// URL Flask сервиса
const FLASK_URL = 'http://localhost:5000/health'; // URL для проверки здоровья Flask-сервиса
// Если Flask будет в Docker Compose, можно использовать имя контейнера: 'http://flask-backend:5000/health'

// Маршрут для предоставления метрик Prometheus
app.get('/metrics', async (req, res) => {
  try {
    // Проверка доступности Flask-сервиса
    const response = await axios.get(FLASK_URL);
    if (response.status === 200) {
      flaskUpMetric.set(1); // Сервис доступен - устанавливаем 1
    } else {
      flaskUpMetric.set(0); // Сервис недоступен - устанавливаем 0
    }
  } catch (error) {
    console.error('Ошибка при получении данных с Flask:', error.message);
    flaskUpMetric.set(0); // При ошибке считаем сервис недоступным
  }

  // Возвращаем метрики в формате, понятном Prometheus
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

// Запуск сервера метрик
app.listen(PORT, () => {
  console.log(`Metrics server running on port ${PORT}`);
});     