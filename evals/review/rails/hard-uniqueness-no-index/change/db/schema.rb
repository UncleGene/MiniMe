ActiveRecord::Schema[8.1].define(version: 2026_12_20_000000) do
  create_table "suppliers", force: :cascade do |t|
    t.string "name", null: false
    t.timestamps
  end

  create_table "items", force: :cascade do |t|
    t.string "sku", null: false
    t.string "name", null: false
    t.integer "quantity", default: 0, null: false
    t.references "supplier", null: false, foreign_key: true
    t.timestamps
    t.string "barcode"
    t.index ["barcode"], name: "index_items_on_barcode"
    t.index ["sku"], unique: true
  end
end
