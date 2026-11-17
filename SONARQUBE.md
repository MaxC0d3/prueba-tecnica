# Análisis con SonarQube

La instancia local está en <http://localhost:9000>. Inicia el contenedor con `docker start sonarqube` si está detenido. Entra con las credenciales de la instancia y crea un token en **My Account → Security → Generate Tokens**. El token necesita permiso para ejecutar análisis en ambos proyectos.

Instala [SonarScanner CLI](https://docs.sonarsource.com/sonarqube-server/latest/analyzing-source-code/scanners/sonarscanner/) y define estas variables en tu terminal:

```sh
export SONAR_HOST_URL=http://localhost:9000
export SONAR_TOKEN='tu-token'
```

Ejecuta el scanner desde cada carpeta para publicar dos proyectos separados:

```sh
cd backend
sonar-scanner
cd ../frontend
sonar-scanner
```

Consulta los resultados en <http://localhost:9000> después de ejecutar el scanner; los proyectos aparecen como `cemaco-backend` y `cemaco-frontend`. Las configuraciones analizan `src/` e identifican `test/` como pruebas. La cobertura no se informa porque estos proyectos todavía no generan reportes LCOV.

Abre cada proyecto y entra en **Issues** para revisar los hallazgos; prioriza seguridad y confiabilidad. El Quality Gate actual en estado **OK** no implica que no existan incidencias históricas.
