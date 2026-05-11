#!/bin/bash
OPENSEARCH_URL="${OPENSEARCH_URL:-http://localhost:9200}"

echo "Creating business_locations index in OpenSearch..."

curl -s -X PUT "$OPENSEARCH_URL/business_locations" \
  -H "Content-Type: application/json" \
  -d '{
    "settings": {
      "number_of_shards": 1,
      "number_of_replicas": 0
    },
    "mappings": {
      "properties": {
        "businessId":        { "type": "keyword" },
        "locationId":        { "type": "keyword" },
        "name":              { "type": "text", "fields": { "keyword": { "type": "keyword" } } },
        "category":          { "type": "keyword" },
        "description":       { "type": "text" },
        "tags":              { "type": "text" },
        "address":           { "type": "text" },
        "city":              { "type": "keyword" },
        "isOpen":            { "type": "boolean" },
        "location":          { "type": "geo_point" },
        "currentWaitMinutes":{ "type": "integer" },
        "waitingCount":      { "type": "integer" }
      }
    }
  }'

echo ""
echo "✓ business_locations index created."
