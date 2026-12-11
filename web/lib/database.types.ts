
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "census_areas": {
                  Row: {
                    "boundary": unknown,"centroid": unknown,"country": string,"created_at": string,"dwellings": number | null,"geo_id": string,"geo_level": string,"id": string,"land_km2": number | null,"municipality": string | null,"population": number | null,"region": string,"source_id": string | null,"updated_at": string,"vintage": number
                  }
                  ComputedFields: never
                  Insert: {
                    "boundary"?: unknown,"centroid": unknown,"country": string,"created_at"?: string,"dwellings"?: number | null,"geo_id": string,"geo_level": string,"id"?: string,"land_km2"?: number | null,"municipality"?: string | null,"population"?: number | null,"region": string,"source_id"?: string | null,"updated_at"?: string,"vintage": number
                  }
                  Update: {
                    "boundary"?: unknown,"centroid"?: unknown,"country"?: string,"created_at"?: string,"dwellings"?: number | null,"geo_id"?: string,"geo_level"?: string,"id"?: string,"land_km2"?: number | null,"municipality"?: string | null,"population"?: number | null,"region"?: string,"source_id"?: string | null,"updated_at"?: string,"vintage"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "census_areas_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"dev_tickets": {
                  Row: {
                    "area": string,"ask": string,"changed": string,"check_steps": string,"created_at": string,"created_by": string,"follow_ups": NonNullable<Json>,"id": string,"num": number,"owner": string | null,"status": string,"step": number | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area": string,"ask"?: string,"changed"?: string,"check_steps"?: string,"created_at"?: string,"created_by"?: string,"follow_ups"?: NonNullable<Json>,"id": string,"num": number,"owner"?: string | null,"status"?: string,"step"?: number | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "area"?: string,"ask"?: string,"changed"?: string,"check_steps"?: string,"created_at"?: string,"created_by"?: string,"follow_ups"?: NonNullable<Json>,"id"?: string,"num"?: number,"owner"?: string | null,"status"?: string,"step"?: number | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"dsos": {
                  Row: {
                    "created_at": string,"description": string | null,"estimated_practice_count": number | null,"founded_year": number | null,"headquarters_city": string | null,"headquarters_state": string | null,"id": string,"last_verified_at": string | null,"legal_name": string | null,"name": string,"ownership_model": string | null,"parent_dso_id": string | null,"slug": string | null,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"estimated_practice_count"?: number | null,"founded_year"?: number | null,"headquarters_city"?: string | null,"headquarters_state"?: string | null,"id"?: string,"last_verified_at"?: string | null,"legal_name"?: string | null,"name": string,"ownership_model"?: string | null,"parent_dso_id"?: string | null,"slug"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"estimated_practice_count"?: number | null,"founded_year"?: number | null,"headquarters_city"?: string | null,"headquarters_state"?: string | null,"id"?: string,"last_verified_at"?: string | null,"legal_name"?: string | null,"name"?: string,"ownership_model"?: string | null,"parent_dso_id"?: string | null,"slug"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dsos_parent_dso_id_fkey"
      columns: ["parent_dso_id"]
isOneToOne: false
      referencedRelation: "dsos"
      referencedColumns: ["id"]
    }
                  ]
                },"field_provenance": {
                  Row: {
                    "confidence": Database["public"]['Enums']["confidence_level"],"created_at": string,"entity_id": string,"entity_type": string,"field_name": string,"id": string,"notes": string | null,"source_id": string | null,"source_url": string | null,"updated_at": string,"value_text": string | null,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confidence"?: Database["public"]['Enums']["confidence_level"],"created_at"?: string,"entity_id": string,"entity_type": string,"field_name": string,"id"?: string,"notes"?: string | null,"source_id"?: string | null,"source_url"?: string | null,"updated_at"?: string,"value_text"?: string | null,"verified_at"?: string | null
                  }
                  Update: {
                    "confidence"?: Database["public"]['Enums']["confidence_level"],"created_at"?: string,"entity_id"?: string,"entity_type"?: string,"field_name"?: string,"id"?: string,"notes"?: string | null,"source_id"?: string | null,"source_url"?: string | null,"updated_at"?: string,"value_text"?: string | null,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "field_provenance_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"growth_signals": {
                  Row: {
                    "confidence": Database["public"]['Enums']["confidence_level"],"created_at": string,"description": string | null,"detected_at": string,"dso_id": string | null,"id": string,"magnitude": number | null,"metadata": NonNullable<Json>,"occurred_at": string | null,"practice_id": string | null,"signal_type": Database["public"]['Enums']["signal_type"],"source_id": string | null,"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confidence"?: Database["public"]['Enums']["confidence_level"],"created_at"?: string,"description"?: string | null,"detected_at"?: string,"dso_id"?: string | null,"id"?: string,"magnitude"?: number | null,"metadata"?: NonNullable<Json>,"occurred_at"?: string | null,"practice_id"?: string | null,"signal_type": Database["public"]['Enums']["signal_type"],"source_id"?: string | null,"title"?: string | null
                  }
                  Update: {
                    "confidence"?: Database["public"]['Enums']["confidence_level"],"created_at"?: string,"description"?: string | null,"detected_at"?: string,"dso_id"?: string | null,"id"?: string,"magnitude"?: number | null,"metadata"?: NonNullable<Json>,"occurred_at"?: string | null,"practice_id"?: string | null,"signal_type"?: Database["public"]['Enums']["signal_type"],"source_id"?: string | null,"title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "growth_signals_dso_id_fkey"
      columns: ["dso_id"]
isOneToOne: false
      referencedRelation: "dsos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "growth_signals_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "growth_signals_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "growth_signals_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"list_practices": {
                  Row: {
                    "added_at": string,"list_id": string,"note": string | null,"practice_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"list_id": string,"note"?: string | null,"practice_id": string
                  }
                  Update: {
                    "added_at"?: string,"list_id"?: string,"note"?: string | null,"practice_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "list_practices_list_id_fkey"
      columns: ["list_id"]
isOneToOne: false
      referencedRelation: "lists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "list_practices_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "list_practices_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    }
                  ]
                },"lists": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"market_clinics": {
                  Row: {
                    "address": string | null,"country": string,"created_at": string,"id": string,"location": unknown,"match_method": string | null,"name": string | null,"practice_id": string | null,"region": string,"source": string,"source_id": string,"source_release": string | null,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"country": string,"created_at"?: string,"id"?: string,"location": unknown,"match_method"?: string | null,"name"?: string | null,"practice_id"?: string | null,"region": string,"source": string,"source_id": string,"source_release"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"country"?: string,"created_at"?: string,"id"?: string,"location"?: unknown,"match_method"?: string | null,"name"?: string | null,"practice_id"?: string | null,"region"?: string,"source"?: string,"source_id"?: string,"source_release"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "market_clinics_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "market_clinics_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    }
                  ]
                },"owners": {
                  Row: {
                    "city": string | null,"created_at": string,"dso_id": string | null,"id": string,"kind": Database["public"]['Enums']["owner_kind"],"last_verified_at": string | null,"name": string,"notes": string | null,"state": string | null,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"created_at"?: string,"dso_id"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["owner_kind"],"last_verified_at"?: string | null,"name": string,"notes"?: string | null,"state"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "city"?: string | null,"created_at"?: string,"dso_id"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["owner_kind"],"last_verified_at"?: string | null,"name"?: string,"notes"?: string | null,"state"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "owners_dso_id_fkey"
      columns: ["dso_id"]
isOneToOne: false
      referencedRelation: "dsos"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_competition": {
                  Row: {
                    "catchment": string | null,"census_vintage": number | null,"clinic_release": string | null,"clinics_nearby": number | null,"computed_at": string,"created_at": string,"level": string | null,"matched_clinic_id": string | null,"peer_group": string | null,"practice_id": string,"reach_km": number | null,"residents_in_reach": number | null,"residents_per_clinic": number | null,"rural_km": number | null,"score": number | null,"setting": string | null,"updated_at": string,"urban_km": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "catchment"?: string | null,"census_vintage"?: number | null,"clinic_release"?: string | null,"clinics_nearby"?: number | null,"computed_at"?: string,"created_at"?: string,"level"?: string | null,"matched_clinic_id"?: string | null,"peer_group"?: string | null,"practice_id": string,"reach_km"?: number | null,"residents_in_reach"?: number | null,"residents_per_clinic"?: number | null,"rural_km"?: number | null,"score"?: number | null,"setting"?: string | null,"updated_at"?: string,"urban_km"?: number | null
                  }
                  Update: {
                    "catchment"?: string | null,"census_vintage"?: number | null,"clinic_release"?: string | null,"clinics_nearby"?: number | null,"computed_at"?: string,"created_at"?: string,"level"?: string | null,"matched_clinic_id"?: string | null,"peer_group"?: string | null,"practice_id"?: string,"reach_km"?: number | null,"residents_in_reach"?: number | null,"residents_per_clinic"?: number | null,"rural_km"?: number | null,"score"?: number | null,"setting"?: string | null,"updated_at"?: string,"urban_km"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_competition_matched_clinic_id_fkey"
      columns: ["matched_clinic_id"]
isOneToOne: false
      referencedRelation: "market_clinics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_competition_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: true
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_competition_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: true
      referencedRelation: "practices"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_events": {
                  Row: {
                    "created_at": string,"details": NonNullable<Json>,"event_type": Database["public"]['Enums']["practice_event_type"],"id": string,"new_dso_id": string | null,"new_ownership_type": Database["public"]['Enums']["ownership_type"] | null,"new_status": Database["public"]['Enums']["practice_status"] | null,"occurred_at": string,"old_dso_id": string | null,"old_ownership_type": Database["public"]['Enums']["ownership_type"] | null,"old_status": Database["public"]['Enums']["practice_status"] | null,"practice_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"event_type": Database["public"]['Enums']["practice_event_type"],"id"?: string,"new_dso_id"?: string | null,"new_ownership_type"?: Database["public"]['Enums']["ownership_type"] | null,"new_status"?: Database["public"]['Enums']["practice_status"] | null,"occurred_at"?: string,"old_dso_id"?: string | null,"old_ownership_type"?: Database["public"]['Enums']["ownership_type"] | null,"old_status"?: Database["public"]['Enums']["practice_status"] | null,"practice_id": string
                  }
                  Update: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"event_type"?: Database["public"]['Enums']["practice_event_type"],"id"?: string,"new_dso_id"?: string | null,"new_ownership_type"?: Database["public"]['Enums']["ownership_type"] | null,"new_status"?: Database["public"]['Enums']["practice_status"] | null,"occurred_at"?: string,"old_dso_id"?: string | null,"old_ownership_type"?: Database["public"]['Enums']["ownership_type"] | null,"old_status"?: Database["public"]['Enums']["practice_status"] | null,"practice_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_events_new_dso_id_fkey"
      columns: ["new_dso_id"]
isOneToOne: false
      referencedRelation: "dsos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_events_old_dso_id_fkey"
      columns: ["old_dso_id"]
isOneToOne: false
      referencedRelation: "dsos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_events_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_events_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_providers": {
                  Row: {
                    "created_at": string,"end_date": string | null,"id": string,"is_owner": boolean,"practice_id": string,"provider_id": string,"role": string | null,"start_date": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date"?: string | null,"id"?: string,"is_owner"?: boolean,"practice_id": string,"provider_id": string,"role"?: string | null,"start_date"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string | null,"id"?: string,"is_owner"?: boolean,"practice_id"?: string,"provider_id"?: string,"role"?: string | null,"start_date"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_providers_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_providers_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_providers_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "providers"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_technologies": {
                  Row: {
                    "confidence": Database["public"]['Enums']["confidence_level"],"created_at": string,"deployment": string | null,"detected_via": string | null,"evidence_url": string | null,"first_detected_at": string | null,"id": string,"is_current": boolean,"last_detected_at": string | null,"practice_id": string,"source_id": string | null,"technology_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confidence"?: Database["public"]['Enums']["confidence_level"],"created_at"?: string,"deployment"?: string | null,"detected_via"?: string | null,"evidence_url"?: string | null,"first_detected_at"?: string | null,"id"?: string,"is_current"?: boolean,"last_detected_at"?: string | null,"practice_id": string,"source_id"?: string | null,"technology_id": string,"updated_at"?: string
                  }
                  Update: {
                    "confidence"?: Database["public"]['Enums']["confidence_level"],"created_at"?: string,"deployment"?: string | null,"detected_via"?: string | null,"evidence_url"?: string | null,"first_detected_at"?: string | null,"id"?: string,"is_current"?: boolean,"last_detected_at"?: string | null,"practice_id"?: string,"source_id"?: string | null,"technology_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_technologies_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_technologies_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_technologies_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_technologies_technology_id_fkey"
      columns: ["technology_id"]
isOneToOne: false
      referencedRelation: "technologies"
      referencedColumns: ["id"]
    }
                  ]
                },"practices": {
                  Row: {
                    "accepting_new_patients": boolean | null,"accepting_new_patients_verified_at": string | null,"accepts_walk_ins": boolean | null,"address_line1": string | null,"address_line2": string | null,"address_normalized": string | null,"booking_url": string | null,"cdcp_participating": boolean | null,"city": string | null,"country": string,"created_at": string,"dba": string | null,"direct_billing": boolean | null,"domain": string | null,"domain_created_at": string | null,"domain_expires_at": string | null,"dso_id": string | null,"email": string | null,"external_ids": NonNullable<Json>,"fax": string | null,"fee_guide_aligned": boolean | null,"google_place_id": string | null,"hours": Json | null,"id": string,"insurance_plans": (string)[],"languages": (string)[],"last_crawled_at": string | null,"last_verified_at": string | null,"latitude": number | null,"longitude": number | null,"name": string,"npi": string | null,"open_evenings": boolean | null,"open_saturdays": boolean | null,"open_sundays": boolean | null,"opened_year": number | null,"operatory_count": number | null,"owner_id": string | null,"ownership_type": Database["public"]['Enums']["ownership_type"],"parking_type": string | null,"phone": string | null,"postal_code": string | null,"practice_type": string | null,"provider_count_admin": number | null,"provider_count_assistants": number | null,"provider_count_dentists": number | null,"provider_count_hygienists": number | null,"published_pricing": boolean | null,"record_completeness_score": number | null,"services": (string)[],"slug": string | null,"specialties": (string)[],"staff_count": number | null,"state": string | null,"status": Database["public"]['Enums']["practice_status"],"transit_accessible": boolean | null,"updated_at": string,"website": string | null,"weekly_open_hours": number | null,"wheelchair_accessible": boolean | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepting_new_patients"?: boolean | null,"accepting_new_patients_verified_at"?: string | null,"accepts_walk_ins"?: boolean | null,"address_line1"?: string | null,"address_line2"?: string | null,"address_normalized"?: string | null,"booking_url"?: string | null,"cdcp_participating"?: boolean | null,"city"?: string | null,"country"?: string,"created_at"?: string,"dba"?: string | null,"direct_billing"?: boolean | null,"domain"?: string | null,"domain_created_at"?: string | null,"domain_expires_at"?: string | null,"dso_id"?: string | null,"email"?: string | null,"external_ids"?: NonNullable<Json>,"fax"?: string | null,"fee_guide_aligned"?: boolean | null,"google_place_id"?: string | null,"hours"?: Json | null,"id"?: string,"insurance_plans"?: (string)[],"languages"?: (string)[],"last_crawled_at"?: string | null,"last_verified_at"?: string | null,"latitude"?: number | null,"longitude"?: number | null,"name": string,"npi"?: string | null,"open_evenings"?: boolean | null,"open_saturdays"?: boolean | null,"open_sundays"?: boolean | null,"opened_year"?: number | null,"operatory_count"?: number | null,"owner_id"?: string | null,"ownership_type"?: Database["public"]['Enums']["ownership_type"],"parking_type"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"practice_type"?: string | null,"provider_count_admin"?: number | null,"provider_count_assistants"?: number | null,"provider_count_dentists"?: number | null,"provider_count_hygienists"?: number | null,"published_pricing"?: boolean | null,"record_completeness_score"?: number | null,"services"?: (string)[],"slug"?: string | null,"specialties"?: (string)[],"staff_count"?: number | null,"state"?: string | null,"status"?: Database["public"]['Enums']["practice_status"],"transit_accessible"?: boolean | null,"updated_at"?: string,"website"?: string | null,"weekly_open_hours"?: number | null,"wheelchair_accessible"?: boolean | null
                  }
                  Update: {
                    "accepting_new_patients"?: boolean | null,"accepting_new_patients_verified_at"?: string | null,"accepts_walk_ins"?: boolean | null,"address_line1"?: string | null,"address_line2"?: string | null,"address_normalized"?: string | null,"booking_url"?: string | null,"cdcp_participating"?: boolean | null,"city"?: string | null,"country"?: string,"created_at"?: string,"dba"?: string | null,"direct_billing"?: boolean | null,"domain"?: string | null,"domain_created_at"?: string | null,"domain_expires_at"?: string | null,"dso_id"?: string | null,"email"?: string | null,"external_ids"?: NonNullable<Json>,"fax"?: string | null,"fee_guide_aligned"?: boolean | null,"google_place_id"?: string | null,"hours"?: Json | null,"id"?: string,"insurance_plans"?: (string)[],"languages"?: (string)[],"last_crawled_at"?: string | null,"last_verified_at"?: string | null,"latitude"?: number | null,"longitude"?: number | null,"name"?: string,"npi"?: string | null,"open_evenings"?: boolean | null,"open_saturdays"?: boolean | null,"open_sundays"?: boolean | null,"opened_year"?: number | null,"operatory_count"?: number | null,"owner_id"?: string | null,"ownership_type"?: Database["public"]['Enums']["ownership_type"],"parking_type"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"practice_type"?: string | null,"provider_count_admin"?: number | null,"provider_count_assistants"?: number | null,"provider_count_dentists"?: number | null,"provider_count_hygienists"?: number | null,"published_pricing"?: boolean | null,"record_completeness_score"?: number | null,"services"?: (string)[],"slug"?: string | null,"specialties"?: (string)[],"staff_count"?: number | null,"state"?: string | null,"status"?: Database["public"]['Enums']["practice_status"],"transit_accessible"?: boolean | null,"updated_at"?: string,"website"?: string | null,"weekly_open_hours"?: number | null,"wheelchair_accessible"?: boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "practices_dso_id_fkey"
      columns: ["dso_id"]
isOneToOne: false
      referencedRelation: "dsos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practices_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "owners"
      referencedColumns: ["id"]
    }
                  ]
                },"providers": {
                  Row: {
                    "created_at": string,"credentials": string | null,"dental_school": string | null,"first_name": string | null,"full_name": string,"graduation_year": number | null,"id": string,"last_name": string | null,"last_verified_at": string | null,"license_number": string | null,"license_state": string | null,"license_status": Database["public"]['Enums']["license_status"],"npi": string | null,"primary_specialty": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"credentials"?: string | null,"dental_school"?: string | null,"first_name"?: string | null,"full_name": string,"graduation_year"?: number | null,"id"?: string,"last_name"?: string | null,"last_verified_at"?: string | null,"license_number"?: string | null,"license_state"?: string | null,"license_status"?: Database["public"]['Enums']["license_status"],"npi"?: string | null,"primary_specialty"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"credentials"?: string | null,"dental_school"?: string | null,"first_name"?: string | null,"full_name"?: string,"graduation_year"?: number | null,"id"?: string,"last_name"?: string | null,"last_verified_at"?: string | null,"license_number"?: string | null,"license_state"?: string | null,"license_status"?: Database["public"]['Enums']["license_status"],"npi"?: string | null,"primary_specialty"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"research_runs": {
                  Row: {
                    "duration_ms": number | null,"error": string | null,"extracted": Json | null,"finished_at": string | null,"id": string,"input_tokens": number | null,"mode": string,"model": string | null,"output_tokens": number | null,"practice_id": string,"research_notes": string | null,"searches_used": number | null,"started_at": string,"status": string,"updated_fields": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "duration_ms"?: number | null,"error"?: string | null,"extracted"?: Json | null,"finished_at"?: string | null,"id"?: string,"input_tokens"?: number | null,"mode"?: string,"model"?: string | null,"output_tokens"?: number | null,"practice_id": string,"research_notes"?: string | null,"searches_used"?: number | null,"started_at"?: string,"status"?: string,"updated_fields"?: (string)[]
                  }
                  Update: {
                    "duration_ms"?: number | null,"error"?: string | null,"extracted"?: Json | null,"finished_at"?: string | null,"id"?: string,"input_tokens"?: number | null,"mode"?: string,"model"?: string | null,"output_tokens"?: number | null,"practice_id"?: string,"research_notes"?: string | null,"searches_used"?: number | null,"started_at"?: string,"status"?: string,"updated_fields"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "research_runs_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "research_runs_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    }
                  ]
                },"review_snapshots": {
                  Row: {
                    "captured_at": string,"created_at": string,"first_review_at": string | null,"id": string,"most_recent_review_at": string | null,"platform": string,"practice_id": string,"rating": number | null,"review_count": number | null,"source_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "captured_at": string,"created_at"?: string,"first_review_at"?: string | null,"id"?: string,"most_recent_review_at"?: string | null,"platform": string,"practice_id": string,"rating"?: number | null,"review_count"?: number | null,"source_id"?: string | null
                  }
                  Update: {
                    "captured_at"?: string,"created_at"?: string,"first_review_at"?: string | null,"id"?: string,"most_recent_review_at"?: string | null,"platform"?: string,"practice_id"?: string,"rating"?: number | null,"review_count"?: number | null,"source_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_snapshots_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practice_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_snapshots_practice_id_fkey"
      columns: ["practice_id"]
isOneToOne: false
      referencedRelation: "practices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_snapshots_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"sources": {
                  Row: {
                    "category": string | null,"created_at": string,"description": string | null,"id": string,"key": string,"name": string,"reliability": Database["public"]['Enums']["confidence_level"],"updated_at": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"key": string,"name": string,"reliability"?: Database["public"]['Enums']["confidence_level"],"updated_at"?: string,"url"?: string | null
                  }
                  Update: {
                    "category"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"key"?: string,"name"?: string,"reliability"?: Database["public"]['Enums']["confidence_level"],"updated_at"?: string,"url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"technologies": {
                  Row: {
                    "category": Database["public"]['Enums']["technology_category"],"created_at": string,"id": string,"name": string,"updated_at": string,"vendor": string | null,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["technology_category"],"created_at"?: string,"id"?: string,"name": string,"updated_at"?: string,"vendor"?: string | null,"website"?: string | null
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["technology_category"],"created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string,"vendor"?: string | null,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "practice_overview": {
                  Row: {
                    "city": string | null,"current_pms": string | null,"dso_name": string | null,"id": string,"last_verified_at": string | null,"name": string,"owner_name": string | null,"ownership_type": Database["public"]['Enums']["ownership_type"],"slug": string | null,"state": string | null,"status": Database["public"]['Enums']["practice_status"]
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "admin_dev_ticket_create":
{ Args: { "p_area": string,"p_ask": string,"p_title": string }; Returns: {
              "area": string,
"ask": string,
"changed": string,
"check_steps": string,
"created_at": string,
"created_by": string,
"follow_ups": NonNullable<Json>,
"id": string,
"num": number,
"owner": string | null,
"status": string,
"step": number | null,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "dev_tickets"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_dev_ticket_follow_up":
{ Args: { "p_id": string,"p_text": string }; Returns: {
              "area": string,
"ask": string,
"changed": string,
"check_steps": string,
"created_at": string,
"created_by": string,
"follow_ups": NonNullable<Json>,
"id": string,
"num": number,
"owner": string | null,
"status": string,
"step": number | null,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "dev_tickets"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_dev_ticket_set_status":
{ Args: { "p_id": string,"p_status": string }; Returns: {
              "area": string,
"ask": string,
"changed": string,
"check_steps": string,
"created_at": string,
"created_by": string,
"follow_ups": NonNullable<Json>,
"id": string,
"num": number,
"owner": string | null,
"status": string,
"step": number | null,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "dev_tickets"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_dev_tickets":
{ Args: Record<PropertyKey, never>; Returns: {
              "area": string,
"ask": string,
"changed": string,
"check_steps": string,
"created_at": string,
"created_by": string,
"follow_ups": NonNullable<Json>,
"id": string,
"num": number,
"owner": string | null,
"status": string,
"step": number | null,
"title": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "dev_tickets"
        isOneToOne: false
        isSetofReturn: true
      } },
"admin_research_run":
{ Args: { "p_id": string }; Returns: {
              "duration_ms": number,"error": string,"extracted": Json,"finished_at": string,"id": string,"input_tokens": number,"mode": string,"model": string,"output_tokens": number,"practice_id": string,"practice_name": string,"practice_slug": string,"research_notes": string,"searches_used": number,"started_at": string,"status": string,"updated_fields": (string)[]
            }[]
                           },
"admin_research_runs":
{ Args: { "p_limit"?: number }; Returns: {
              "duration_ms": number,"error": string,"finished_at": string,"id": string,"mode": string,"model": string,"practice_city": string,"practice_id": string,"practice_name": string,"practice_slug": string,"practice_state": string,"searches_used": number,"started_at": string,"status": string,"updated_fields": (string)[]
            }[]
                           },
"dev_tracker_reply":
{ Args: { "p_id": string,"p_text": string }; Returns: {
              "area": string,
"ask": string,
"changed": string,
"check_steps": string,
"created_at": string,
"created_by": string,
"follow_ups": NonNullable<Json>,
"id": string,
"num": number,
"owner": string | null,
"status": string,
"step": number | null,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "dev_tickets"
        isOneToOne: true
        isSetofReturn: false
      } },
"dev_tracker_save":
{ Args: { "p_ticket": Json }; Returns: {
              "area": string,
"ask": string,
"changed": string,
"check_steps": string,
"created_at": string,
"created_by": string,
"follow_ups": NonNullable<Json>,
"id": string,
"num": number,
"owner": string | null,
"status": string,
"step": number | null,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "dev_tickets"
        isOneToOne: true
        isSetofReturn: false
      } },
"is_active_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"population_within":
{ Args: { "lat": number,"lng": number,"radius_km": number }; Returns: number
                           },
"show_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"show_trgm":
{ Args: { "": string }; Returns: (string)[]
                           }
          }
          Enums: {
            "confidence_level": "confirmed"|"estimated"|"inferred"|"unverified","license_status": "active"|"inactive"|"expired"|"unknown","owner_kind": "individual"|"company"|"unknown","ownership_type": "independent"|"dso"|"group"|"unknown","practice_event_type": "added"|"ownership_changed"|"status_changed"|"researched","practice_status": "active"|"inactive"|"closed"|"unknown","signal_type": "new_location"|"closure"|"ownership_change"|"dso_affiliation"|"hiring"|"provider_added"|"provider_departed"|"technology_change"|"review_growth"|"expansion"|"rebrand"|"other","technology_category": "pms"|"imaging"|"ehr"|"patient_comms"|"scheduling"|"billing"|"website"|"analytics"|"other"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "confidence_level": ["confirmed", "estimated", "inferred", "unverified"],"license_status": ["active", "inactive", "expired", "unknown"],"owner_kind": ["individual", "company", "unknown"],"ownership_type": ["independent", "dso", "group", "unknown"],"practice_event_type": ["added", "ownership_changed", "status_changed", "researched"],"practice_status": ["active", "inactive", "closed", "unknown"],"signal_type": ["new_location", "closure", "ownership_change", "dso_affiliation", "hiring", "provider_added", "provider_departed", "technology_change", "review_growth", "expansion", "rebrand", "other"],"technology_category": ["pms", "imaging", "ehr", "patient_comms", "scheduling", "billing", "website", "analytics", "other"]
          }
        }
} as const
