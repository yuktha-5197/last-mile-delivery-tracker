CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================
-- USERS
-- =========================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('CUSTOMER', 'AGENT', 'ADMIN')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- ZONES
-- =========================

CREATE TABLE zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- AREAS
-- =========================

CREATE TABLE areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    zone_id UUID NOT NULL REFERENCES zones(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (name, zone_id)
);

-- =========================
-- DELIVERY AGENTS
-- =========================

CREATE TABLE delivery_agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id),
    current_latitude DECIMAL(10, 7),
    current_longitude DECIMAL(10, 7),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- RATE CARDS
-- =========================

CREATE TABLE rate_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_type VARCHAR(10) NOT NULL
        CHECK (order_type IN ('B2B', 'B2C')),
    from_zone_id UUID NOT NULL REFERENCES zones(id),
    to_zone_id UUID NOT NULL REFERENCES zones(id),
    rate_per_kg DECIMAL(10, 2) NOT NULL CHECK (rate_per_kg >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (order_type, from_zone_id, to_zone_id)
);

-- =========================
-- COD SETTINGS
-- =========================

CREATE TABLE cod_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_type VARCHAR(10) NOT NULL UNIQUE
        CHECK (order_type IN ('B2B', 'B2C')),
    surcharge DECIMAL(10, 2) NOT NULL CHECK (surcharge >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- ORDERS
-- =========================

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL REFERENCES users(id),

    pickup_address TEXT NOT NULL,
    pickup_area_id UUID NOT NULL REFERENCES areas(id),

    drop_address TEXT NOT NULL,
    drop_area_id UUID NOT NULL REFERENCES areas(id),

    length DECIMAL(10, 2) NOT NULL CHECK (length > 0),
    breadth DECIMAL(10, 2) NOT NULL CHECK (breadth > 0),
    height DECIMAL(10, 2) NOT NULL CHECK (height > 0),

    actual_weight DECIMAL(10, 2) NOT NULL CHECK (actual_weight > 0),
    volumetric_weight DECIMAL(10, 2) NOT NULL CHECK (volumetric_weight > 0),
    billable_weight DECIMAL(10, 2) NOT NULL CHECK (billable_weight > 0),

    order_type VARCHAR(10) NOT NULL
        CHECK (order_type IN ('B2B', 'B2C')),

    payment_type VARCHAR(10) NOT NULL
        CHECK (payment_type IN ('PREPAID', 'COD')),

    base_charge DECIMAL(10, 2) NOT NULL DEFAULT 0,
    cod_surcharge DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total_charge DECIMAL(10, 2) NOT NULL DEFAULT 0,

    status VARCHAR(30) NOT NULL DEFAULT 'CREATED'
        CHECK (
            status IN (
                'CREATED',
                'ASSIGNED',
                'PICKED_UP',
                'IN_TRANSIT',
                'OUT_FOR_DELIVERY',
                'DELIVERED',
                'FAILED',
                'RESCHEDULED',
                'CANCELLED'
            )
        ),

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- ORDER ASSIGNMENTS
-- =========================

CREATE TABLE order_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id),
    agent_id UUID NOT NULL REFERENCES delivery_agents(id),
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    assigned_by UUID REFERENCES users(id),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- =========================
-- TRACKING HISTORY
-- =========================

CREATE TABLE tracking_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id),
    status VARCHAR(30) NOT NULL,
    actor_id UUID REFERENCES users(id),
    remarks TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- RESCHEDULES
-- =========================

CREATE TABLE reschedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id),
    old_date DATE NOT NULL,
    new_date DATE NOT NULL,
    reason TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- NOTIFICATIONS
-- =========================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id),
    user_id UUID NOT NULL REFERENCES users(id),
    type VARCHAR(30) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
    sent_at TIMESTAMP
);

-- =========================
-- INDEXES
-- =========================

CREATE INDEX idx_users_email
    ON users(email);

CREATE INDEX idx_areas_zone
    ON areas(zone_id);

CREATE INDEX idx_orders_customer
    ON orders(customer_id);

CREATE INDEX idx_orders_status
    ON orders(status);

CREATE INDEX idx_assignments_agent
    ON order_assignments(agent_id);

CREATE INDEX idx_tracking_order
    ON tracking_history(order_id);

CREATE INDEX idx_notifications_user
    ON notifications(user_id);