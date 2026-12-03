#!/bin/sh
# Deploy the Maven-built GeoServer WAR with the project's data directory.
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JAVA_HOME="$ROOT/runtime/jre/Contents/Home"
GEOSERVER_HOME="$ROOT/runtime/geoserver"
DATA_DIR="$ROOT/geoserver_data"
PORT="${PORT:-8088}"

WAR="$ROOT/geoserver/target/geoserver.war"
if [ ! -f "$WAR" ]; then
    set -- "$ROOT"/geoserver/target/geoserver-*.war
    if [ "$#" -ne 1 ] || [ ! -f "$1" ]; then
        printf '%s\n' "Expected one GeoServer WAR in $ROOT/geoserver/target." \
            "Build it with: mvn -f geoserver/pom.xml clean package" >&2
        exit 1
    fi
    WAR="$1"
fi

if [ ! -x "$JAVA_HOME/bin/java" ] || [ ! -f "$GEOSERVER_HOME/start.jar" ]; then
    printf '%s\n' "The local Java and Jetty runtime is required under $ROOT/runtime." >&2
    exit 1
fi

DEPLOY_DIR="$ROOT/runtime/geoserver-maven/webapps"
mkdir -p "$DEPLOY_DIR"
# Jetty uses the deployed filename as the context path. Copy the archive so
# Jetty sees geoserver.war even when Maven includes a version in its filename.
STAGED_WAR="$(mktemp "$DEPLOY_DIR/.geoserver.XXXXXX")"
trap 'rm -f "$STAGED_WAR"' EXIT
trap 'exit 1' HUP INT TERM
cp "$WAR" "$STAGED_WAR"
mv -f "$STAGED_WAR" "$DEPLOY_DIR/geoserver.war"
trap - EXIT HUP INT TERM

cd "$GEOSERVER_HOME"
export GEOSERVER_DATA_DIR="$DATA_DIR"
exec "$JAVA_HOME/bin/java" -Xms256m -Xmx1g \
    -DGEOSERVER_DATA_DIR="$DATA_DIR" \
    -Dapp-schema.properties="$DATA_DIR/app-schema.properties" \
    -jar start.jar "jetty.http.port=$PORT" jetty.http.host=127.0.0.1 \
    "jetty.deploy.webappsDir=$DEPLOY_DIR" jetty.deploy.scanInterval=0
