# Suray AIO v2

## Requisitos

- Node.js instalado
- npm instalado

## Instalación

Instalar las dependencias del proyecto:

```
npm install
```

## Ejecutar en modo desarrollo

```
npm run dev
```

Esto inicia el servidor de desarrollo de Vite. La URL quedará disponible en la terminal.

## Compilar para producción

```
npm run build
```

## Previsualizar el build de producción

```
npm run preview
```

## Backend: Supabase o modo local

La app habla con un adaptador (`src/lib/backend/`) que tiene dos implementaciones:

- **Supabase** (`supabaseBackend.js`): se usa si están definidas `VITE_SUPABASE_URL` y
  `VITE_SUPABASE_PUBLISHABLE_KEY`. Usuarios y datos se guardan en la nube y se sincronizan
  entre dispositivos.
- **Local** (`localBackend.js`): se usa si faltan esas variables, o con `VITE_BACKEND=local`.
  Usuarios, sesión y datos quedan en el `localStorage` del navegador (no se sincronizan).
  Al primer uso se crea el usuario `admin` / `admin2323`; conviene cambiarle la contraseña
  desde el módulo Usuarios.

Las variables `VITE_` se incluyen al compilar: después de cambiarlas en Netlify hay que volver a desplegar.
