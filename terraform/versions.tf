terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Remote state (DevOps W11 best practice). Create the bucket first, then enable:
  # backend "s3" {
  #   bucket         = "sunogov-tfstate"
  #   key            = "sunogov/terraform.tfstate"
  #   region         = "ap-south-1"
  #   dynamodb_table = "sunogov-tf-lock"
  #   encrypt        = true
  # }
}
