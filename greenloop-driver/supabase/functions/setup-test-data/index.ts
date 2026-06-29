import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Check if test user already exists
    const { data: existingUser } = await supabase.auth.admin.listUsers();
    const deliveryUser = existingUser?.users?.find(u => u.email === 'delivery@greenloop.com');

    let userId: string;

    if (deliveryUser) {
      console.log('Delivery partner user already exists');
      userId = deliveryUser.id;
    } else {
      // Create the delivery partner test user
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email: 'delivery@greenloop.com',
        password: 'delivery123',
        email_confirm: true,
        user_metadata: {
          full_name: 'Demo Delivery Partner',
        },
      });

      if (createError) {
        console.error('Error creating user:', createError);
        throw createError;
      }

      userId = newUser.user.id;
      console.log('Created delivery partner user:', userId);
    }

    // Check if delivery_partner role exists
    const { data: existingRole } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', userId)
      .eq('role', 'delivery_partner')
      .maybeSingle();

    if (!existingRole) {
      // Add delivery_partner role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role: 'delivery_partner' });

      if (roleError) {
        console.error('Error adding role:', roleError);
      } else {
        console.log('Added delivery_partner role');
      }
    }

    // Check if delivery partner record exists
    const { data: existingPartner } = await supabase
      .from('delivery_partners')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (!existingPartner) {
      // Create delivery partner record
      const { data: partner, error: partnerError } = await supabase
        .from('delivery_partners')
        .insert({
          user_id: userId,
          service_area: 'Metro City Central',
          vehicle_type: 'Electric Van',
          license_number: 'MH01AB1234',
          is_online: true,
          total_pickups_completed: 127,
          rating: 4.85,
        })
        .select()
        .single();

      if (partnerError) {
        console.error('Error creating partner:', partnerError);
      } else {
        console.log('Created delivery partner record:', partner.id);

        // Create a test user for pickups
        const { data: testUser } = await supabase.auth.admin.createUser({
          email: 'testuser@greenloop.com',
          password: 'test123',
          email_confirm: true,
          user_metadata: {
            full_name: 'John Smith',
          },
        });

        if (testUser?.user) {
          // Update the test user's profile
          await supabase
            .from('profiles')
            .update({ 
              phone: '+91 9876543999',
              address: '42 Park Avenue, Metro City',
              city: 'Metro City'
            })
            .eq('id', testUser.user.id);

          // Create sample pickups
          const samplePickups = [
            {
              user_id: testUser.user.id,
              delivery_partner_id: partner.id,
              recycling_company_id: '11111111-1111-1111-1111-111111111111',
              address: '42 Park Avenue, Metro City',
              city: 'Metro City',
              latitude: 19.0760,
              longitude: 72.8777,
              waste_type: 'plastic',
              estimated_weight: 5.5,
              status: 'pending',
              scheduled_date: new Date().toISOString().split('T')[0],
              scheduled_time_slot: '10:00 AM - 12:00 PM',
            },
            {
              user_id: testUser.user.id,
              delivery_partner_id: partner.id,
              recycling_company_id: '22222222-2222-2222-2222-222222222222',
              address: '78 Tech Park, Cyber Hub',
              city: 'Metro City',
              latitude: 19.0830,
              longitude: 72.8900,
              waste_type: 'e_waste',
              estimated_weight: 3.2,
              status: 'accepted',
              scheduled_date: new Date().toISOString().split('T')[0],
              scheduled_time_slot: '2:00 PM - 4:00 PM',
            },
            {
              user_id: testUser.user.id,
              delivery_partner_id: partner.id,
              recycling_company_id: '33333333-3333-3333-3333-333333333333',
              address: '15 Green Valley, Eco Lane',
              city: 'Metro City',
              latitude: 19.0650,
              longitude: 72.8650,
              waste_type: 'organic',
              estimated_weight: 8.0,
              status: 'picked',
              scheduled_date: new Date().toISOString().split('T')[0],
              scheduled_time_slot: '4:00 PM - 6:00 PM',
            },
            {
              user_id: testUser.user.id,
              delivery_partner_id: partner.id,
              recycling_company_id: '11111111-1111-1111-1111-111111111111',
              address: '99 Ocean Drive, Beach Road',
              city: 'Metro City',
              latitude: 19.0550,
              longitude: 72.8300,
              waste_type: 'paper',
              estimated_weight: 2.0,
              status: 'delivered',
              scheduled_date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
              delivered_at: new Date(Date.now() - 86400000).toISOString(),
            },
            {
              user_id: testUser.user.id,
              delivery_partner_id: partner.id,
              recycling_company_id: '22222222-2222-2222-2222-222222222222',
              address: '33 Industrial Estate, Factory Road',
              city: 'Metro City',
              latitude: 19.0900,
              longitude: 72.8500,
              waste_type: 'metal',
              estimated_weight: 15.0,
              status: 'delivered',
              scheduled_date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
              delivered_at: new Date(Date.now() - 172800000).toISOString(),
            },
          ];

          const { error: pickupsError } = await supabase
            .from('pickups')
            .insert(samplePickups);

          if (pickupsError) {
            console.error('Error creating pickups:', pickupsError);
          } else {
            console.log('Created sample pickups');
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Test data setup complete',
        credentials: {
          email: 'delivery@greenloop.com',
          password: 'delivery123'
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
