{{- define "sunogov.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "sunogov.fullname" -}}
{{- printf "%s-%s" .Release.Name (include "sunogov.name" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "sunogov.labels" -}}
app.kubernetes.io/name: {{ include "sunogov.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}
