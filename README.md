# CampusFix

A starter campus maintenance issue-reporting platform for a DevOps deployment exercise.

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Containers: Docker
- CI/CD: Jenkins
- Orchestration: Kubernetes

## Local development

### Backend
```bash
cd backend
npm install
npm run dev
```
API: http://localhost:5000/api/issues  
Health: http://localhost:5000/health

### Frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Vite proxies `/api` and `/health` to `localhost:5000`.

## Docker (local)
Build from the project root:
```bash
docker build -t campusfix-backend:6 ./backend
docker build -t campusfix-frontend:6 ./frontend
```

Run backend:
```bash
docker run --rm -p 5000:5000 campusfix-backend:6
```
Run frontend (in another terminal):
```bash
docker run --rm -p 8080:80 campusfix-frontend:6
```
Open http://localhost:8080. The frontend container proxies API requests to the Kubernetes service name by default; for local standalone Docker testing, run the backend and frontend on the same Docker network and set `BACKEND_URL=http://campusfix-backend:5000`, or use Docker Compose if added later.

## Jenkins setup
Create these Jenkins credentials:
- `dockerhub-credentials`: Username with password/token (Username with password type).
- `kubeconfig`: Secret file containing a kubeconfig that can access the target Kubernetes cluster.

Set the Jenkins job to use this repository and its `Jenkinsfile`.
The pipeline expects a Docker Hub username in the Jenkins parameter `DOCKERHUB_USERNAME` (or set it as a job parameter/environment variable). It publishes:
- `<DOCKERHUB_USERNAME>/campusfix-backend:6`
- `<DOCKERHUB_USERNAME>/campusfix-frontend:6`

The Kubernetes manifests use the same image names. Update `k8s/backend-deployment.yaml` and `k8s/frontend-deployment.yaml` if you prefer a different Docker Hub namespace/tag.

## Kubernetes
The manifests are in `k8s/`. Before deployment, replace `YOUR_DOCKERHUB_USERNAME` in both Deployment files with your Docker Hub username, then:
```bash
kubectl apply -f k8s/
kubectl get pods
kubectl get services
```
For Minikube access:
```bash
minikube service campusfix-frontend
```

## Important notes
- This is a learning/MVP starter. Issue data is held in memory and resets when the backend pod restarts.
- The backend allows CORS for the local Vite development server; production traffic is served through the frontend Nginx reverse proxy.
- Kubernetes images use `imagePullPolicy: Always` so newly pushed tags are pulled.
