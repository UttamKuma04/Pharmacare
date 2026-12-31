#!/bin/bash
# Runs on the EC2 instance during a deploy. Copies every /pharmacare/* value
# from SSM Parameter Store into app.env, which Docker Compose passes to the app.
# Settings that exist only in app.env (ALLOWED_HOSTS and so on) are kept.
set -euo pipefail
umask 077

ENV_FILE=/opt/pharmacare/app.env
REGION=ap-south-1

names=$(aws ssm get-parameters-by-path --region "$REGION" --path /pharmacare \
  --query 'Parameters[].Name' --output text)
[ -n "$names" ] || { echo "No parameters under /pharmacare" >&2; exit 1; }

next=$(mktemp "$ENV_FILE.XXXXXX")
trap 'rm -f "$next"' EXIT
cp "$ENV_FILE" "$next"
# A missing final newline would glue the first new value onto the last line.
[ -z "$(tail -c1 "$next")" ] || echo >> "$next"

for name in $names; do
  key=${name##*/}
  value=$(aws ssm get-parameter --region "$REGION" --with-decryption \
    --name "$name" --query 'Parameter.Value' --output text)
  [ -n "$value" ] || { echo "$name is empty" >&2; exit 1; }
  sed -i "/^${key}=/d" "$next"
  printf '%s=%s\n' "$key" "$value" >> "$next"
done

cp -p "$ENV_FILE" "$ENV_FILE.bak"
mv "$next" "$ENV_FILE"
echo "app.env refreshed: $(echo $names | wc -w) values from SSM"
