<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | School Profiles
        |--------------------------------------------------------------------------
        */

        Schema::create('school_profiles', function (Blueprint $table) {
            $table->id();

            // Institutional identity
            $table->string('school_name');
            $table->string('abbreviation', 50)->nullable();
            $table->string('registration_number', 100)->nullable()->unique();

            // Institution classification
            $table->string('institution_type', 30);
            $table->string('highest_division_level', 20)->default('faculty');
            $table->string('ownership_type', 50)->nullable();
            $table->string('education_level', 100)->nullable();

            // Institutional information
            $table->string('motto')->nullable();
            $table->text('mission')->nullable();
            $table->text('vision')->nullable();
            $table->json('core_values')->nullable();

            // Location relationships
            $table->foreignId('county_id')
                ->nullable()
                ->constrained('counties')
                ->nullOnDelete();

            $table->foreignId('constituency_id')
                ->nullable()
                ->constrained('constituencies')
                ->nullOnDelete();

            $table->foreignId('ward_id')
                ->nullable()
                ->constrained('wards')
                ->nullOnDelete();

            $table->foreignId('location_id')
                ->nullable()
                ->constrained('locations')
                ->nullOnDelete();

            // Physical and postal addresses
            $table->string('physical_address')->nullable();
            $table->string('postal_address')->nullable();
            $table->string('postal_code', 20)->nullable();

            // Primary contact information
            $table->string('website')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();

            // Additional information
            $table->json('extra')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['institution_type', 'deleted_at']);
            $table->index('highest_division_level');
        });

        /*
        |--------------------------------------------------------------------------
        | School Contacts
        |--------------------------------------------------------------------------
        */

        Schema::create('school_contacts', function (Blueprint $table) {
            $table->id();

            $table->string('contact_type', 50);
            // phone, email, website, social, fax

            $table->string('label', 100)->nullable();
            $table->string('value', 255);

            $table->boolean('is_primary')->default(false);
            $table->boolean('is_public')->default(true);
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['contact_type', 'is_active']);
            $table->index(['display_order', 'is_active']);
        });

        /*
        |--------------------------------------------------------------------------
        | School Themes
        |--------------------------------------------------------------------------
        */

        Schema::create('school_themes', function (Blueprint $table) {
            $table->id();

            $table->string('name', 100);

            $table->char('primary_color', 7)->default('#3498db');
            $table->char('secondary_color', 7)->default('#2ecc71');
            $table->char('accent_color', 7)->default('#e74c3c');
            $table->char('text_color', 7)->default('#333333');
            $table->char('background_color', 7)->default('#ffffff');

            $table->string('font_family', 100)->nullable();
            $table->json('settings')->nullable();

            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_active', 'is_default']);
        });

        /*
        |--------------------------------------------------------------------------
        | School Images & Slides
        |--------------------------------------------------------------------------
        |
        | Images are independent of school_profiles.
        | Each tenant manages its images within its own database.
        |
        */

        Schema::create('school_images', function (Blueprint $table) {
            $table->id();

            // Polymorphic owner (Faculty / School / Department / Programme / Course)
            // Nullable: existing rows can remain unattached (school-level media).
            $table->nullableMorphs('imageable'); // imageable_type, imageable_id + composite index

            // Image classification
            $table->string('image_type', 50);
            // logo, favicon, hero, banner, gallery, staff,
            // student, event, news, background, other

            // Storage information
            $table->string('disk', 50)->default('public');
            $table->string('image_path');

            $table->string('provider', 50)->nullable();
            $table->string('provider_asset_id')->nullable();

            // Image metadata
            $table->unsignedBigInteger('image_size')->nullable();
            $table->unsignedInteger('image_width')->nullable();
            $table->unsignedInteger('image_height')->nullable();

            $table->string('alt_text')->nullable();
            $table->string('caption')->nullable();

            // Optional slide content
            $table->string('title', 150)->nullable();
            $table->string('subtitle', 255)->nullable();
            $table->text('description')->nullable();

            // Optional call-to-action
            $table->string('button_text', 80)->nullable();
            $table->string('button_url')->nullable();
            $table->boolean('open_in_new_tab')->default(false);

            // Slide appearance
            $table->unsignedTinyInteger('background_overlay')->default(0);

            // Display settings
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_public')->default(true);
            $table->boolean('is_active')->default(true);

            // Scheduling
            $table->timestamp('start_date')->nullable();
            $table->timestamp('end_date')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(
                ['image_type', 'is_active', 'display_order'],
                'school_images_type_order_index'
            );

            $table->index(
                ['start_date', 'end_date'],
                'school_images_schedule_index'
            );

            // Owner lookups (programme cards, department galleries, etc.)
            $table->index(
                ['imageable_type', 'imageable_id', 'image_type', 'is_active', 'display_order'],
                'school_images_owner_type_order_index'
            );
        });

        /*
        |--------------------------------------------------------------------------
        | School Settings
        |--------------------------------------------------------------------------
        */

        Schema::create('school_settings', function (Blueprint $table) {
            $table->id();

            $table->string('group', 100)->default('general');
            $table->string('key', 150);

            $table->longText('value')->nullable();
            $table->string('type', 30)->default('string');
            // string, integer, boolean, json, decimal

            $table->text('description')->nullable();
            $table->boolean('is_public')->default(false);

            $table->timestamps();

            $table->unique(['group', 'key']);
            $table->index('group');
        });

        /*
        |--------------------------------------------------------------------------
        | School Campuses
        |--------------------------------------------------------------------------
        */

        Schema::create('school_campuses', function (Blueprint $table) {
            $table->id();

            $table->string('name', 150);
            $table->string('code', 50)->unique();

            $table->boolean('is_main')->default(false);

            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();

            $table->string('county', 100)->nullable();
            $table->string('sub_county', 100)->nullable();
            $table->string('physical_address')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_active', 'is_main']);
        });

        /*
        |--------------------------------------------------------------------------
        | Custom Fields
        |--------------------------------------------------------------------------
        */

        Schema::create('custom_fields', function (Blueprint $table) {
            $table->id();

            $table->string('entity_type', 100);
            // student, staff, guardian, applicant, etc.

            $table->string('name', 150);
            $table->string('field_key', 100);
            $table->string('field_type', 40);
            // text, textarea, number, date, select, checkbox, file

            $table->json('options')->nullable();
            $table->text('help_text')->nullable();
            $table->string('placeholder')->nullable();

            $table->boolean('is_required')->default(false);
            $table->boolean('is_active')->default(true);

            $table->unsignedInteger('display_order')->default(0);

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['entity_type', 'field_key'],
                'custom_fields_entity_key_unique'
            );

            $table->index(['entity_type', 'is_active']);
        });

        /*
        |--------------------------------------------------------------------------
        | Custom Field Values
        |--------------------------------------------------------------------------
        */

        Schema::create('custom_field_values', function (Blueprint $table) {
            $table->id();

            $table->foreignId('custom_field_id')
                ->constrained('custom_fields')
                ->cascadeOnDelete();

            $table->morphs('customizable');

            $table->longText('value')->nullable();

            $table->timestamps();

            $table->unique(
                [
                    'custom_field_id',
                    'customizable_type',
                    'customizable_id',
                ],
                'custom_field_value_unique'
            );
        });

        /*
        |--------------------------------------------------------------------------
        | Document Templates
        |--------------------------------------------------------------------------
        */

        Schema::create('document_templates', function (Blueprint $table) {
            $table->id();

            $table->string('name', 150);
            $table->string('document_type', 100);
            // receipt, report_card, admission_letter, etc.

            $table->string('description')->nullable();
            $table->longText('content')->nullable();

            $table->string('header_image_path')->nullable();
            $table->string('footer_text')->nullable();

            $table->json('settings')->nullable();

            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['document_type', 'is_active']);
        });

        /*
        |--------------------------------------------------------------------------
        | Notification Templates
        |--------------------------------------------------------------------------
        */

        Schema::create('notification_templates', function (Blueprint $table) {
            $table->id();

            $table->string('name', 150);
            $table->string('event', 100);
            $table->string('channel', 30);
            // sms, email, whatsapp, push

            $table->string('subject')->nullable();
            $table->longText('message');

            $table->json('variables')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->unique(['event', 'channel']);
            $table->index(['channel', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_templates');
        Schema::dropIfExists('document_templates');
        Schema::dropIfExists('custom_field_values');
        Schema::dropIfExists('custom_fields');
        Schema::dropIfExists('school_campuses');
        Schema::dropIfExists('school_settings');
        Schema::dropIfExists('school_images');
        Schema::dropIfExists('school_themes');
        Schema::dropIfExists('school_contacts');
        Schema::dropIfExists('school_profiles');
    }
};
