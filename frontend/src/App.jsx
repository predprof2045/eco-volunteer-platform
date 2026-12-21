import { useState, useEffect } from 'react';
import axios from 'axios';

const API = `http://${window.location.hostname}:8000`;

export default function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [formData, setFormData] = useState({
    email: '', password: '', full_name: '', role: 'volunteer',
    city: 'Москва', skills: 'сортировка', safety_clearances: '18+,инструктаж'
  });

  const [projects, setProjects] = useState([]);
  const [events, setEvents] = useState([]);
  const [matches, setMatches] = useState({});
  const [message, setMessage] = useState('');

  const [newProj, setNewProj] = useState({ title: '', description: '', city: 'Москва', eco_metric_goal: '500 кг пластика' });
  const [newEv, setNewEv] = useState({ project_id: '', title: '', start_time: '', end_time: '', required_skills: 'сортировка', safety_reqs: '18+' });

  const loadData = async () => {
    try {
      const pRes = await axios.get(`${API}/projects`);
      const eRes = await axios.get(`${API}/events`);
      setProjects(pRes.data);
      setEvents(eRes.data);
      if (pRes.data.length > 0 && !newEv.project_id) {
        setNewEv(prev => ({ ...prev, project_id: pRes.data[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const endpoint = authMode === 'login' ? '/login' : '/register';
      const res = await axios.post(`${API}${endpoint}`, formData);
      setUser(res.data);
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Ошибка авторизации');
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/projects`, { ...newProj, organizer_id: user.id });
      setNewProj({ title: '', description: '', city: 'Москва', eco_metric_goal: '500 кг пластика' });
      setMessage('Проект успешно создан!');
      loadData();
    } catch (err) {
      setMessage('Ошибка при создании проекта');
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/events`, { ...newEv, project_id: Number(newEv.project_id) });
      setMessage('Мероприятие добавлено!');
      loadData();
    } catch (err) {
      setMessage('Ошибка при создании мероприятия');
    }
  };

  const handleJoinEvent = async (eventId) => {
    try {
      const res = await axios.post(`${API}/events/${eventId}/register/${user.id}`);
      setMessage(res.data.message);
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Ошибка записи');
    }
  };

  const handleMatch = async (eventId) => {
    try {
      const res = await axios.get(`${API}/events/${eventId}/match`);
      setMatches(prev => ({ ...prev, [eventId]: res.data }));
    } catch (err) {
      setMessage('Ошибка подбора');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-emerald-50">
        <div className="bg-white p-6 rounded-xl shadow-md w-full max-w-md">
          <h1 className="text-2xl font-bold text-emerald-700 mb-2 text-center">🌿 Эко-Волонтёр</h1>
          <p className="text-sm text-gray-500 text-center mb-6">Платформа управления добровольческими проектами</p>

          {message && <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm">{message}</div>}

          <div className="flex gap-2 mb-4">
            <button onClick={() => setAuthMode('login')} className={`flex-1 py-2 rounded font-medium ${authMode === 'login' ? 'bg-emerald-600 text-white' : 'bg-gray-100'}`}>Вход</button>
            <button onClick={() => setAuthMode('register')} className={`flex-1 py-2 rounded font-medium ${authMode === 'register' ? 'bg-emerald-600 text-white' : 'bg-gray-100'}`}>Регистрация</button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            <input type="email" placeholder="Email" required className="w-full border p-2 rounded"
              value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
            <input type="password" placeholder="Пароль" required className="w-full border p-2 rounded"
              value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />

            {authMode === 'register' && (
              <>
                <input type="text" placeholder="ФИО" required className="w-full border p-2 rounded"
                  value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} />
                <select className="w-full border p-2 rounded" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}>
                  <option value="volunteer">Роль: Волонтёр</option>
                  <option value="coordinator">Роль: Координатор</option>
                  <option value="organizer">Роль: Организатор</option>
                </select>
                <input type="text" placeholder="Город (например: Москва)" className="w-full border p-2 rounded"
                  value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
                <input type="text" placeholder="Навыки через запятую (сортировка,водитель)" className="w-full border p-2 rounded"
                  value={formData.skills} onChange={e => setFormData({ ...formData, skills: e.target.value })} />
                <input type="text" placeholder="Допуски безопасности (18+,инструктаж)" className="w-full border p-2 rounded"
                  value={formData.safety_clearances} onChange={e => setFormData({ ...formData, safety_clearances: e.target.value })} />
              </>
            )}

            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded font-semibold">
              {authMode === 'login' ? 'Войти' : 'Зарегистрироваться'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-emerald-700 text-white p-4 shadow">
        <div className="max-w-5xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <h1 className="text-xl font-bold">🌿 Эко-Волонтёр</h1>
          <div className="flex items-center gap-4 text-sm">
            <span>{user.full_name} ({user.role})</span>
            <button onClick={() => setUser(null)} className="bg-emerald-800 px-3 py-1 rounded hover:bg-emerald-900">Выйти</button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 space-y-6">
        {message && (
          <div className="bg-blue-100 border-l-4 border-blue-500 text-blue-800 p-3 rounded flex justify-between">
            <span>{message}</span>
            <button onClick={() => setMessage('')} className="font-bold">✕</button>
          </div>
        )}

        {(user.role === 'organizer' || user.role === 'coordinator') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={handleCreateProject} className="bg-white p-4 rounded-xl shadow space-y-3">
              <h2 className="font-bold text-lg text-emerald-700">Создать эко-проект</h2>
              <input type="text" placeholder="Название (например: Очистка парка)" required className="w-full border p-2 rounded"
                value={newProj.title} onChange={e => setNewProj({ ...newProj, title: e.target.value })} />
              <textarea placeholder="Описание задач" required className="w-full border p-2 rounded"
                value={newProj.description} onChange={e => setNewProj({ ...newProj, description: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Город" className="border p-2 rounded"
                  value={newProj.city} onChange={e => setNewProj({ ...newProj, city: e.target.value })} />
                <input type="text" placeholder="Цель (напр. 500 кг)" className="border p-2 rounded"
                  value={newProj.eco_metric_goal} onChange={e => setNewProj({ ...newProj, eco_metric_goal: e.target.value })} />
              </div>
              <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded font-medium">Добавить проект</button>
            </form>

            <form onSubmit={handleCreateEvent} className="bg-white p-4 rounded-xl shadow space-y-3">
              <h2 className="font-bold text-lg text-emerald-700">Добавить мероприятие в расписание</h2>
              <select className="w-full border p-2 rounded" required value={newEv.project_id} onChange={e => setNewEv({ ...newEv, project_id: e.target.value })}>
                <option value="">Выберите проект...</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              <input type="text" placeholder="Название смены / выезда" required className="w-full border p-2 rounded"
                value={newEv.title} onChange={e => setNewEv({ ...newEv, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <label className="text-gray-500">Начало:</label>
                  <input type="datetime-local" required className="w-full border p-2 rounded"
                    value={newEv.start_time} onChange={e => setNewEv({ ...newEv, start_time: e.target.value })} />
                </div>
                <div>
                  <label className="text-gray-500">Окончание:</label>
                  <input type="datetime-local" required className="w-full border p-2 rounded"
                    value={newEv.end_time} onChange={e => setNewEv({ ...newEv, end_time: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Навыки (сортировка)" className="border p-2 rounded"
                  value={newEv.required_skills} onChange={e => setNewEv({ ...newEv, required_skills: e.target.value })} />
                <input type="text" placeholder="Безопасность (18+)" className="border p-2 rounded"
                  value={newEv.safety_reqs} onChange={e => setNewEv({ ...newEv, safety_reqs: e.target.value })} />
              </div>
              <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded font-medium">Создать мероприятие</button>
            </form>
          </div>
        )}

        <section>
          <h2 className="text-xl font-bold mb-3">Активные эко-проекты</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map(p => (
              <div key={p.id} className="bg-white p-4 rounded-xl shadow border-t-4 border-emerald-500">
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-lg">{p.title}</h3>
                  <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-1 rounded">{p.city}</span>
                </div>
                <p className="text-gray-600 text-sm my-2">{p.description}</p>
                <div className="text-xs font-semibold text-emerald-700">🎯 Эко-цель: {p.eco_metric_goal}</div>
              </div>
            ))}
            {projects.length === 0 && <p className="text-gray-500 text-sm">Проектов пока нет. Войдите как Организатор, чтобы создать первый!</p>}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-3">Расписание смен и умный подбор</h2>
          <div className="space-y-4">
            {events.map(ev => (
              <div key={ev.id} className="bg-white p-4 rounded-xl shadow">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h3 className="font-bold text-lg">{ev.title}</h3>
                    <p className="text-sm text-gray-500">
                      🕒 {new Date(ev.start_time).toLocaleString()} — {new Date(ev.end_time).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      Навыки: <b>{ev.required_skills || 'не требуются'}</b> | Безопасность: <b>{ev.safety_reqs || 'базовая'}</b>
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {user.role === 'volunteer' && (
                      <button onClick={() => handleJoinEvent(ev.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded text-sm font-medium">
                        Записаться на смену
                      </button>
                    )}
                    <button onClick={() => handleMatch(ev.id)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded text-sm font-medium">
                      🔍 Подобрать волонтёров
                    </button>
                  </div>
                </div>

                {matches[ev.id] && (
                  <div className="mt-4 pt-3 border-t">
                    <h4 className="text-sm font-bold text-indigo-700 mb-2">Подходящие кандидаты (по рейтингу, навыкам и расписанию):</h4>
                    {matches[ev.id].length === 0 ? (
                      <p className="text-xs text-gray-500">Нет свободных волонтёров с нужными навыками и допусками.</p>
                    ) : (
                      <ul className="space-y-1 text-sm">
                        {matches[ev.id].map((m, idx) => (
                          <li key={m.id} className="flex justify-between bg-indigo-50 px-3 py-1.5 rounded">
                            <span>{idx + 1}. <b>{m.full_name}</b></span>
                            <span className="text-indigo-700 font-semibold">Индекс соответствия: {m.score}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
