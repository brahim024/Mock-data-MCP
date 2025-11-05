// ============================================
// init-scripts/02-init-acdp-data.js
// ACDP (Ad Context Data Protocol) Database Initialization Script
// ============================================

db = db.getSiblingDB('mcp_acdp_db');

print('Starting ACDP Data Generation...');

// ============================================
// 1. CLEANUP
// ============================================

db.channels.drop();
db.programs.drop();
db.ad_breaks.drop();
db.inventory_prices.drop();
db.audience_data.drop();

// ============================================
// 2. CREATE COLLECTIONS WITH VALIDATION
// ============================================

print('Creating collections...');

// Channels
db.createCollection("channels", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["channel_id", "channel_name"],
      properties: {
        channel_id: { bsonType: "string" },
        channel_name: { bsonType: "string" }
      }
    }
  }
});

// Programs (EPG)
db.createCollection("programs", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["program_id", "channel_id", "title", "start_time", "end_time", "genre"],
      properties: {
        program_id: { bsonType: "string" },
        channel_id: { bsonType: "string" },
        title: { bsonType: "string" },
        start_time: { bsonType: "date" },
        end_time: { bsonType: "date" },
        genre: { bsonType: "string" }
      }
    }
  }
});

// Ad Breaks
db.createCollection("ad_breaks", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["ad_break_id", "program_id", "start_time", "duration_seconds", "is_sold"],
      properties: {
        ad_break_id: { bsonType: "string" },
        program_id: { bsonType: "string" },
        start_time: { bsonType: "date" },
        duration_seconds: { bsonType: "int" },
        is_sold: { bsonType: "bool" }
      }
    }
  }
});

// Inventory Price
db.createCollection("inventory_prices", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["inventory_id", "ad_length_seconds", "cost", "currency"],
      properties: {
        inventory_id: { bsonType: "string" },
        ad_length_seconds: { bsonType: "int" },
        cost: { bsonType: "double" },
        currency: { bsonType: "string" }
      }
    }
  }
});

// Audience Data
db.createCollection("audience_data", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["data_id", "inventory_id", "region", "operator", "estimated_impressions"],
      properties: {
        data_id: { bsonType: "string" },
        inventory_id: { bsonType: "string" },
        region: { bsonType: "string" },
        operator: { bsonType: "string" },
        estimated_impressions: { bsonType: "int" }
      }
    }
  }
});

print('Collections created successfully!');

// ============================================
// 3. INSERT CHANNELS
// ============================================

print('Inserting channel data...');

const channel = {
  channel_id: "al_aoula",
  channel_name: "Al Aoula"
};

db.channels.insertOne(channel);

// ============================================
// 4. GENERATE PROGRAMS (EPG) FOR 3 WEEKS
// ============================================

print('Generating 3-week EPG for Al Aoula...');

const genres = ["News", "Sports", "Drama", "Comedy", "Documentary", "Movies", "Talk Show"];
const totalDays = 21;
const startDate = new Date("2025-11-04T00:00:00Z");
const programs = [];
let programCounter = 1;

for (let day = 0; day < totalDays; day++) {
  let currentTime = new Date(startDate);
  currentTime.setDate(currentTime.getDate() + day);

  while (currentTime.getHours() < 24) {
    const duration = [30, 45, 60, 90][Math.floor(Math.random() * 4)];
    const genre = genres[Math.floor(Math.random() * genres.length)];
    const programId = `prog_${String(programCounter).padStart(5, '0')}`;
    const title = genre === "News" ? "L'khbar" : `${genre} Show ${programCounter}`;

    const start_time = new Date(currentTime);
    const end_time = new Date(currentTime.getTime() + duration * 60000);

    if (end_time.getDate() !== start_time.getDate()) {
      end_time.setHours(23, 59, 59, 999);
    }

    programs.push({
      program_id: programId,
      channel_id: channel.channel_id,
      title: title,
      start_time: start_time,
      end_time: end_time,
      genre: genre
    });

    programCounter++;
    currentTime = new Date(end_time.getTime() + 60000); // 1-min gap

    if (currentTime.getDate() !== start_time.getDate()) {
      break;
    }
  }
}

db.programs.insertMany(programs);

print(`Inserted ${programs.length} programs.`);

// ============================================
// 5. GENERATE AD BREAKS
// ============================================

print('Generating ad breaks...');

const adBreaks = [];
let adBreakCounter = 1;

programs.forEach(program => {
  // 1 to 3 ad breaks per program
  const adCount = Math.floor(Math.random() * 3) + 1;
  for (let i = 0; i < adCount; i++) {
    const adStart = new Date(program.start_time.getTime() + (program.end_time - program.start_time) * (i + 0.5) / (adCount + 1));
    const adDuration = [60, 120, 180][Math.floor(Math.random() * 3)];

    adBreaks.push({
      ad_break_id: `ad_${String(adBreakCounter).padStart(6, '0')}`,
      program_id: program.program_id,
      start_time: adStart,
      duration_seconds: adDuration,
      is_sold: Math.random() > 0.3
    });

    adBreakCounter++;
  }
});

db.ad_breaks.insertMany(adBreaks);
print(`Inserted ${adBreaks.length} ad breaks.`);

// ============================================
// 6. GENERATE INVENTORY PRICE DATA
// ============================================

print('Generating inventory pricing...');

const inventoryPrices = [];
const currencies = ["DHS", "EUR"];

adBreaks.forEach(ad => {
  const price = 10000 + Math.random() * 40000;
  const length = [15, 30, 45, 60][Math.floor(Math.random() * 4)];
  inventoryPrices.push({
    inventory_id: ad.ad_break_id,
    ad_length_seconds: length,
    cost: price,
    currency: currencies[Math.floor(Math.random() * currencies.length)]
  });
});

db.inventory_prices.insertMany(inventoryPrices);
print(`Inserted ${inventoryPrices.length} inventory pricing records.`);

// ============================================
// 7. GENERATE AUDIENCE DATA
// ============================================

print('Generating audience data...');

const audienceData = [];
const regions = ["Morocco", "France", "Spain"];
const operators = ["Maroc Telecom", "Orange", "Free", "All"];
let dataCounter = 1;

inventoryPrices.forEach(inv => {
  const count = Math.floor(Math.random() * 3) + 1;
  for (let i = 0; i < count; i++) {
    audienceData.push({
      data_id: `aud_${String(dataCounter).padStart(6, '0')}`,
      inventory_id: inv.inventory_id,
      region: regions[Math.floor(Math.random() * regions.length)],
      operator: operators[Math.floor(Math.random() * operators.length)],
      estimated_impressions: Math.floor(50000 + Math.random() * 300000)
    });
    dataCounter++;
  }
});

db.audience_data.insertMany(audienceData);
print(`Inserted ${audienceData.length} audience records.`);

// ============================================
// 8. INDEXES
// ============================================

print('Creating indexes...');

db.channels.createIndex({ channel_id: 1 }, { unique: true });
db.programs.createIndex({ program_id: 1 }, { unique: true });
db.ad_breaks.createIndex({ ad_break_id: 1 }, { unique: true });
db.inventory_prices.createIndex({ inventory_id: 1 }, { unique: true });
db.audience_data.createIndex({ data_id: 1 }, { unique: true });

// ============================================
// 9. SUMMARY
// ============================================

print('\n========================================');
print('✅ ACDP Data Generation Complete!');
print('========================================');
print('Channels:       ' + db.channels.countDocuments());
print('Programs:       ' + db.programs.countDocuments());
print('Ad Breaks:      ' + db.ad_breaks.countDocuments());
print('InventoryPrice: ' + db.inventory_prices.countDocuments());
print('AudienceData:   ' + db.audience_data.countDocuments());
print('========================================');
print('Date Range: November 4 → November 24, 2025 (3 weeks)');
print('Channel: Al Aoula');
print('========================================\n');
