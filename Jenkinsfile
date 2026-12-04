pipeline {
    agent any

    environment {
        DOCKERHUB_USERNAME = 'mutijimaeloi'
        IMAGE_TAG = '7'
        BACKEND_IMAGE = 'mutijimaeloi/campusfix-backend:7'
        FRONTEND_IMAGE = 'mutijimaeloi/campusfix-frontend:7'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Test Backend') {
            steps {
                dir('backend') {
                    sh 'npm install'
                    sh 'npm test'
                }
            }
        }

        stage('Build Frontend') {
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
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_PASS'
                )]) {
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
                withCredentials([file(
                    credentialsId: 'kubeconfig',
                    variable: 'KUBECONFIG_FILE'
                )]) {
                    sh '''
                        export KUBECONFIG="$KUBECONFIG_FILE"

                        kubectl apply -f k8s/namespace.yaml
                        kubectl apply -f k8s/backend-deployment.yaml
                        kubectl apply -f k8s/backend-service.yaml
                        kubectl apply -f k8s/frontend-deployment.yaml
                        kubectl apply -f k8s/frontend-service.yaml

                        kubectl set image deployment/campusfix-backend backend="$BACKEND_IMAGE" -n campusfix
                        kubectl set image deployment/campusfix-frontend frontend="$FRONTEND_IMAGE" -n campusfix

                        kubectl rollout restart deployment/campusfix-backend -n campusfix
                        kubectl rollout restart deployment/campusfix-frontend -n campusfix

                        kubectl rollout status deployment/campusfix-backend -n campusfix --timeout=180s
                        kubectl rollout status deployment/campusfix-frontend -n campusfix --timeout=180s
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'CampusFix CI/CD pipeline completed successfully!'
        }
        failure {
            echo 'CampusFix pipeline failed. Check the console output.'
        }
    }
}
