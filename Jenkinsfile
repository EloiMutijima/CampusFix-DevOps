pipeline {
    agent any

    parameters {
        string(name: 'DOCKERHUB_USERNAME', defaultValue: 'YOUR_DOCKERHUB_USERNAME', description: 'Your Docker Hub username')
        string(name: 'IMAGE_TAG', defaultValue: '6', description: 'Docker image tag/version')
    }

    environment {
        BACKEND_IMAGE = "${params.DOCKERHUB_USERNAME}/campusfix-backend:${params.IMAGE_TAG}"
        FRONTEND_IMAGE = "${params.DOCKERHUB_USERNAME}/campusfix-frontend:${params.IMAGE_TAG}"
        DOCKERHUB_CREDENTIALS = 'dockerhub-credentials'
        KUBECONFIG_CREDENTIALS = 'kubeconfig'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install and Test Backend') {
            steps {
                dir('backend') {
                    sh 'npm install'
                    sh 'npm test'
                }
            }
        }

        stage('Install and Build Frontend') {
            steps {
                dir('frontend') {
                    sh 'npm install'
                    sh 'npm run build'
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh 'docker build -t "$BACKEND_IMAGE" ./backend'
                sh 'docker build -t "$FRONTEND_IMAGE" ./frontend'
            }
        }

        stage('Push Images to Docker Hub') {
            steps {
                withCredentials([usernamePassword(credentialsId: "${DOCKERHUB_CREDENTIALS}", usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
                    sh '''
                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
                        docker push "$BACKEND_IMAGE"
                        docker push "$FRONTEND_IMAGE"
                        docker logout
                    '''
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([file(credentialsId: "${KUBECONFIG_CREDENTIALS}", variable: 'KUBECONFIG_FILE')]) {
                    sh '''
                        export KUBECONFIG="$KUBECONFIG_FILE"
                        kubectl apply -f k8s/namespace.yaml
                        kubectl set image deployment/campusfix-backend backend="$BACKEND_IMAGE" -n campusfix --local=false || true
                        kubectl apply -f k8s/backend-deployment.yaml
                        kubectl apply -f k8s/backend-service.yaml
                        kubectl apply -f k8s/frontend-deployment.yaml
                        kubectl apply -f k8s/frontend-service.yaml
                        kubectl rollout status deployment/campusfix-backend -n campusfix --timeout=180s
                        kubectl rollout status deployment/campusfix-frontend -n campusfix --timeout=180s
                    '''
                }
            }
        }
    }

    post {
        always {
            sh 'docker image prune -f || true'
        }
        success {
            echo 'CampusFix pipeline completed successfully.'
        }
        failure {
            echo 'CampusFix pipeline failed. Check the stage logs above.'
        }
    }
}
