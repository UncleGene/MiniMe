class AddBarcodeToItems < ActiveRecord::Migration[8.1]
  def change
    add_column :items, :barcode, :string
    add_index :items, :barcode
  end
end
