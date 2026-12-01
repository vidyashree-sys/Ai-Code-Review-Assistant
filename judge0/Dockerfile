FROM judge0/judge0:1.13.1

USER root
RUN sed -i 's|-E JUDGE0_VERSION |-E JUDGE0_VERSION -E JAVA_TOOL_OPTIONS |g' /api/app/jobs/isolate_job.rb
USER judge0
