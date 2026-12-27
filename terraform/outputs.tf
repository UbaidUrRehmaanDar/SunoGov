output "ecr_repository_url" {
  description = "ECR repository URL to tag and push images to"
  value       = aws_ecr_repository.app.repository_url
}

output "artifacts_bucket" {
  description = "S3 bucket for build artifacts"
  value       = aws_s3_bucket.artifacts.bucket
}
