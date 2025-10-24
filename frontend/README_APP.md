# Chat Application with Auto-Response

## 📋 Описание проекта

Полнофункциональное чат-приложение с автоматическими ответами от бэкенда, использующее случайные цитаты из Quotable API. Приложение поддерживает аутентификацию через Google, управление чатами, отправку сообщений в реальном времени и автоматическую рассылку сообщений.

## 🏗️ Архитектура приложения

### Frontend
- **React 18** с TypeScript
- **Zustand** - управление состоянием
- **React Router** - маршрутизация
- **Tailwind CSS** - стилизация (без UI библиотек)
- **Socket.io Client** - реалтайм коммуникация

### Backend (Lovable Cloud)
- **Supabase** (PostgreSQL) - база данных
- **Supabase Auth** - аутентификация
- **Edge Functions** - серверная логика
- **Realtime** - подписки на изменения в БД

### База данных

```sql
-- Таблицы
profiles (id, first_name, last_name, created_at, updated_at)
chats (id, user_id, first_name, last_name, created_at, updated_at)
messages (id, chat_id, content, is_user, is_edited, created_at, updated_at)
```

## 📊 Схема работы приложения

```
┌─────────────────┐
│   User Browser  │
│   (React App)   │
└────────┬────────┘
         │
         ├─────────────────────┐
         │                     │
         ▼                     ▼
┌────────────────┐    ┌─────────────────┐
│  Supabase      │    │  Edge Functions │
│  Auth + DB     │◄───│  (get-quote)    │
└────────┬───────┘    └─────────────────┘
         │                     │
         │                     ▼
         │            ┌─────────────────┐
         └───────────►│  Quotable API   │
                      └─────────────────┘
```

## 🚀 Запуск приложения

### Предварительные требования

- Node.js >= 18
- npm или yarn
- Аккаунт в Lovable Cloud (для деплоя)

### Локальная разработка

1. **Клонирование репозитория**
```bash
git clone <repository-url>
cd chat-app
```

2. **Установка зависимостей**
```bash
npm install
```

3. **Переменные окружения**

Файл `.env` уже настроен с Lovable Cloud credentials:
```env
VITE_SUPABASE_URL=<your-supabase-url>
VITE_SUPABASE_PUBLISHABLE_KEY=<your-anon-key>
VITE_SUPABASE_PROJECT_ID=<your-project-id>
```

4. **Запуск приложения**
```bash
npm run dev
```

Приложение будет доступно по адресу: `http://localhost:5173`

### Деплой

Приложение автоматически деплоится через Lovable Cloud при каждом пуше в главную ветку.

## 📚 Основные функции

### ✅ Основные требования (реализовано)

1. **Страница визуализации** - интерфейс соответствует дизайну
2. **3 предустановленных чата** - создаются автоматически при первом входе
3. **Создание нового чата** - диалоговое окно с валидацией (имя и фамилия обязательны)
4. **Обновление существующего чата** - редактирование имени и фамилии
5. **Удаление существующего чата** - с подтверждением
6. **Отправка сообщений** - автоответ с цитатой через 3 секунды
7. **Toast уведомления** - при получении новых сообщений
8. **Поиск чатов** - фильтрация по имени и фамилии
9. **Сохранение в БД** - все данные персистентны

### ✅ Дополнительные требования (реализовано)

1. **Google аутентификация** - вход через Google OAuth
2. **Подтверждение удаления** - AlertDialog перед удалением чата
3. **Автоматическая отправка сообщений** - можно включить кнопкой в хедере
4. **Редактирование своих сообщений** - inline редактирование с пометкой "(edited)"

## 🔧 Технические детали

### State Management (Zustand)

```typescript
interface ChatStore {
  chats: Chat[]
  messages: Message[]
  selectedChatId: string | null
  searchQuery: string
  isAutoMessageEnabled: boolean
  
  // Actions
  fetchChats()
  fetchMessages(chatId)
  createChat(firstName, lastName)
  updateChat(id, firstName, lastName)
  deleteChat(id)
  sendMessage(chatId, content)
  updateMessage(id, content)
}
```

### Realtime Updates

Приложение использует Supabase Realtime для отслеживания изменений:

```typescript
supabase
  .channel('messages-changes')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'messages',
  }, (payload) => {
    // Update UI
  })
```

### Edge Functions

**get-random-quote** - получает случайную цитату из Quotable API
- Endpoint: `https://<project-ref>.functions.supabase.co/get-random-quote`
- Метод: GET
- Response: `{ content: string, author: string }`

### Security (RLS Policies)

Все таблицы защищены Row Level Security:

```sql
-- Пример: пользователи видят только свои чаты
CREATE POLICY "Users can view their own chats"
  ON public.chats FOR SELECT
  USING (auth.uid() = user_id);
```

## 🎨 Компоненты

### Основные компоненты

- `Header` - шапка с кнопкой выхода и переключателем автосообщений
- `ChatList` - список чатов с поиском
- `ChatWindow` - окно чата с сообщениями
- `MessageList` - список сообщений
- `MessageBubble` - отдельное сообщение (с возможностью редактирования)
- `MessageInput` - поле ввода сообщения

### Диалоги

- `CreateChatDialog` - создание нового чата
- `UpdateChatDialog` - редактирование чата
- `DeleteChatDialog` - подтверждение удаления

### Хуки

- `useRealtimeMessages` - подписка на реалтайм обновления сообщений
- `useRandomMessages` - автоматическая отправка сообщений в случайные чаты

## 🔐 Аутентификация

### Email/Password

1. Регистрация с именем и фамилией
2. Автоматическое создание профиля через trigger
3. Вход с email и паролем

### Google OAuth

1. Настроено через Supabase Auth
2. Автоматическое создание профиля
3. Редирект на главную страницу после входа

## 📝 Лучшие практики

### Код

- ✅ TypeScript строгая типизация
- ✅ SOLID принципы
- ✅ Разделение на компоненты
- ✅ Custom hooks для переиспользования логики
- ✅ Centralized state management (Zustand)
- ✅ Error handling и loading states

### Безопасность

- ✅ Row Level Security на всех таблицах
- ✅ Server-side валидация
- ✅ Защита от SQL injection (через ORM)
- ✅ CORS настроен правильно

### UX

- ✅ Loading states
- ✅ Toast уведомления
- ✅ Confirmation dialogs
- ✅ Responsive design
- ✅ Real-time updates

## 🧪 Тестирование

### Как протестировать функционал

1. **Аутентификация**
   - Зарегистрироваться с email
   - Войти через Google

2. **Чаты**
   - Создать новый чат (должны быть заполнены оба поля)
   - Редактировать существующий чат
   - Удалить чат (с подтверждением)
   - Поиск по чатам

3. **Сообщения**
   - Отправить сообщение
   - Дождаться автоответа (3 сек)
   - Редактировать свое сообщение
   - Проверить отметку "(edited)"

4. **Автоматические сообщения**
   - Включить переключатель "Auto Messages"
   - Дождаться отправки сообщения в случайный чат (каждые 10 сек)
   - Проверить уведомление

## 📦 Структура проекта

```
chat-app/
├── src/
│   ├── components/          # React компоненты
│   │   ├── ChatList.tsx
│   │   ├── ChatWindow.tsx
│   │   ├── MessageList.tsx
│   │   └── ...
│   ├── hooks/              # Custom hooks
│   │   ├── useRealtimeMessages.ts
│   │   └── useRandomMessages.ts
│   ├── store/              # Zustand store
│   │   └── chatStore.ts
│   ├── pages/              # Страницы
│   │   ├── Chat.tsx
│   │   └── Auth.tsx
│   └── integrations/       # Supabase интеграция
│       └── supabase/
├── supabase/
│   └── functions/          # Edge functions
│       └── get-random-quote/
└── public/
```

## 🐛 Troubleshooting

### Проблема: Не работают автоответы
**Решение**: Проверьте что edge function `get-random-quote` задеплоена

### Проблема: Не работает Google auth
**Решение**: Настройте Google OAuth в Lovable Cloud dashboard

### Проблема: Не приходят realtime обновления
**Решение**: Проверьте что Realtime включен для таблицы messages

## 📄 API Endpoints

### Edge Functions

#### GET /get-random-quote
Получить случайную цитату

**Response**
```json
{
  "content": "The only way to do great work is to love what you do.",
  "author": "Steve Jobs"
}
```

## 🔗 Полезные ссылки

- [Lovable Documentation](https://docs.lovable.dev/)
- [Supabase Documentation](https://supabase.com/docs)
- [Quotable API](https://github.com/lukePeavey/quotable)
- [Zustand Documentation](https://zustand-demo.pmnd.rs/)

## 👨‍💻 Разработка

### Добавление новых функций

1. Создайте feature branch
2. Реализуйте функцию
3. Протестируйте локально
4. Создайте PR
5. После мержа - автоматический деплой

### Code Style

- Используйте TypeScript
- Следуйте ESLint правилам
- Пишите понятные комментарии
- Разбивайте большие компоненты на маленькие

## 📊 Производительность

- Использование индексов в БД
- Мемоизация дорогих вычислений
- Debounce для поиска
- Lazy loading компонентов (при необходимости)

## 🎯 Будущие улучшения

- [ ] Поддержка файлов и изображений
- [ ] Групповые чаты
- [ ] Эмодзи picker
- [ ] Темная тема
- [ ] Мобильное приложение
- [ ] End-to-end encryption

## 📝 License

MIT

---

**Создано с ❤️ используя Lovable Cloud & Supabase**