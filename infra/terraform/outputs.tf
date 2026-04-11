output "cluster_endpoint" {
  description = "GKE cluster endpoint"
  value       = google_container_cluster.nela.endpoint
  sensitive   = true
}

output "cluster_name" {
  description = "GKE cluster name"
  value       = google_container_cluster.nela.name
}

output "cluster_location" {
  description = "GKE cluster location"
  value       = google_container_cluster.nela.location
}
