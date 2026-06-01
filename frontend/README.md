# SafeTrade Frontend

React + Vite frontend for **SafeTrade - Digital Safety Evidence & Compliance Vault**.

## Stack

- React
- React Router
- Axios
- Material UI
- React Hook Form

## Setup

```bash
cd frontend
npm install
```

## Run development app

```bash
cd frontend
npm run dev
```

Default URL: `http://localhost:5173`

## API integration

Set backend base URL using:

```bash
export VITE_API_BASE_URL=http://localhost:8000/api/v1
```

The UI includes routes for:

- `/login`
- `/dashboard`
- `/sites`
- `/sites/create`
- `/workers`
- `/workers/create`
- `/briefings`
- `/briefings/create`
- `/sessions`
- `/sessions/:id`
- `/attendance`
- `/documents`
- `/compliance`
- `/audit-vault`
- `/reports`
