// Хранилище браузера, которое никогда не бросает исключение (s365). Если cookies
// заблокированы, уже само обращение к `window.sessionStorage` — SecurityError: раньше
// из-за него вместо главной и /book показывался экран ошибки. Когда хранилища нет,
// значения живут в памяти вкладки — до перезагрузки страницы.

const memory = {
  localStorage: new Map<string, string>(),
  sessionStorage: new Map<string, string>(),
}

const create = (kind: keyof typeof memory) => ({
  getItem(key: string): string | null {
    // На сервере память общая для всех посетителей — туда ничего не пишем и не читаем.
    if (typeof window === 'undefined') return null
    try {
      const value = window[kind].getItem(key)
      if (value !== null) return value
    } catch {
      // хранилище недоступно — смотрим память
    }
    return memory[kind].get(key) ?? null
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return
    try {
      window[kind].setItem(key, value)
      memory[kind].delete(key)
    } catch {
      memory[kind].set(key, value)
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return
    memory[kind].delete(key)
    try {
      window[kind].removeItem(key)
    } catch {
      // нечего удалять
    }
  },
})

export const safeLocalStorage = create('localStorage')
export const safeSessionStorage = create('sessionStorage')
