pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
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
