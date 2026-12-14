pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  environment {
    CYPRESS_ADMIN_PASSWORD = credentials('CODE2HIRE_ADMIN_PASSWORD')
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install') {
      steps {
        bat 'npm install'
      }
    }

    stage('Cypress Tests') {
      steps {
        bat 'npx cypress run'
      }
    }
  }

  post {
    always {
      archiveArtifacts(
        artifacts: 'cypress/reports/**/*,cypress/screenshots/**/*,cypress/videos/**/*',
        allowEmptyArchive: true
      )
    }
  }
}
