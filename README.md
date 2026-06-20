
  # 手机配件库存管理

  This is a code bundle for 手机配件库存管理. The original project is available at https://www.figma.com/design/jQpVWPuasKRoSNyplrwvSa/%E6%89%8B%E6%9C%BA%E9%85%8D%E4%BB%B6%E5%BA%93%E5%AD%98%E7%AE%A1%E7%90%86.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

  ## Running with the backend

  Start the API server first:

  ```bash
  cd server
  npm install
  cp .env.example .env
  npm run db:generate
  npm run db:init
  npm run db:seed
  npm run dev
  ```

  Then start the React app in another terminal:

  ```bash
  cp .env.example .env
  npm install
  npm run dev
  ```

  The frontend reads categories from `VITE_API_BASE_URL`, which defaults to `http://127.0.0.1:4000`.

  ## Stage 4: Running with Docker

  This stage runs the app locally with Docker Compose:

  - `frontend`: React production build served by Nginx
  - `backend`: Express + Prisma API
  - `database`: SQLite file persisted on your Mac at `docker-data/server/dev.db`

  Start everything:

  ```bash
  docker compose up --build
  ```

  Open the app:

  ```text
  http://localhost:8080
  ```

  The frontend proxies `/api/*` requests to the backend container, so the browser can use one origin.

  Useful commands:

  ```bash
  docker compose ps
  docker compose logs -f backend
  docker compose logs -f frontend
  docker compose down
  docker compose up --build
  ```

  If you want to reset the Docker SQLite database during learning, stop the containers and delete `docker-data/server/dev.db`.

  ## Product and QA documents

  - [PRD](docs/PRD.md)
  - [Automated Testing Guide](docs/AUTOMATED_TESTING.md)
  - [Test Report](docs/TEST_REPORT.md)
  
