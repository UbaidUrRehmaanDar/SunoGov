variable "aws_region" {
  description = "AWS region for SunoGov infrastructure"
  type        = string
  default     = "ap-south-1"
}

variable "project" {
  description = "Project name used as a resource prefix"
  type        = string
  default     = "sunogov"
}

variable "environment" {
  description = "Deployment environment (dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "image_tag" {
  description = "Docker image tag to keep in ECR (informational)"
  type        = string
  default     = "latest"
}
