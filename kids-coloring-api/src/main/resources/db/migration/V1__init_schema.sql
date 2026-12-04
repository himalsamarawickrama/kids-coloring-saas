-- COPPA / GDPR-K Compliant Schema: Parent accounts only; zero child PII.

CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'PARENT',
    parent_pin_hash VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    family_id UUID NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE subscriptions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    stripe_customer_id VARCHAR(128),
    stripe_subscription_id VARCHAR(128),
    plan VARCHAR(32) NOT NULL, -- MONTHLY ($5.99) | YEARLY ($39.99)
    status VARCHAR(32) NOT NULL, -- ACTIVE | PAST_DUE | CANCELED | NONE
    current_period_end TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE coloring_books (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    category VARCHAR(64) NOT NULL,
    age_range VARCHAR(32) NOT NULL,
    description TEXT NOT NULL,
    printable_pdf_key VARCHAR(255) NOT NULL,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE coloring_pages (
    id VARCHAR(64) PRIMARY KEY,
    book_id VARCHAR(64) NOT NULL REFERENCES coloring_books(id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_free_sample BOOLEAN NOT NULL DEFAULT FALSE,
    svg_asset_key VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE saved_artworks (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    page_id VARCHAR(64) NOT NULL REFERENCES coloring_pages(id) ON DELETE CASCADE,
    snapshot_json TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, page_id)
);

-- Seed initial catalog
INSERT INTO coloring_books (id, title, category, age_range, description, printable_pdf_key, published) VALUES
('book-baby-pets', 'Cuddly Baby Pets', 'Baby Animals', 'Ages 3–6', 'Big friendly outlines designed for little fingers.', 'pdfs/baby-pets.pdf', TRUE),
('book-dino-world', 'Friendly Dinosaurs', 'Dinosaurs', 'Ages 3–8', 'Gentle herbivores and sunny prehistoric volcanoes.', 'pdfs/dino-world.pdf', TRUE);

INSERT INTO coloring_pages (id, book_id, title, sort_order, is_free_sample, svg_asset_key) VALUES
('demo-cute-cat', 'book-baby-pets', 'Playful Kitten', 1, TRUE, 'svgs/demo-cute-cat.json'),
('pet-puppy-2', 'book-baby-pets', 'Sleepy Puppy', 2, FALSE, 'svgs/pet-puppy-2.json'),
('demo-baby-dino', 'book-dino-world', 'Tiny Bronto', 1, TRUE, 'svgs/demo-baby-dino.json'),
('dino-stego-2', 'book-dino-world', 'Spiky Stego', 2, FALSE, 'svgs/dino-stego-2.json');
