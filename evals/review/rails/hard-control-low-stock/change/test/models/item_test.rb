require "test_helper"

class ItemTest < ActiveSupport::TestCase
  test "validates SKU format, uniqueness and quantity" do
    make_item(sku: "A-1")
    [" A-1", "A-", "A 1"].each do |sku|
      assert_not Item.new(sku:, name: "x", supplier:).valid?, sku
    end
    assert_not Item.new(sku: "A-1", name: "x", supplier:).valid?
    assert_not Item.new(sku: "B-1", name: "x", quantity: -1, supplier:).valid?
    assert_not Item.new(sku: "B-1", name: "x", quantity: 1.5, supplier:).valid?
  end

  test "reserve! takes units from stock" do
    item = make_item(quantity: 5)
    item.reserve!(2)
    assert_equal 3, item.reload.quantity
  end

  test "reserve! rejects invalid amounts and overselling" do
    item = make_item(quantity: 1)
    [0, -1, 1.5, "1"].each { |amount| assert_raises(ArgumentError) { item.reserve!(amount) } }
    assert_raises(Item::OutOfStock) { item.reserve!(2) }
    assert_equal 1, item.reload.quantity
  end

  test "low_stock lists items under the threshold, fewest first" do
    make_item(sku: "B-1", quantity: 1)
    make_item(sku: "A-1", quantity: 1)
    make_item(sku: "C-1", quantity: 9)
    assert_equal %w[A-1 B-1], Item.low_stock(2).map(&:sku)
    assert_empty Item.low_stock(0)
    [-1, 1.5, "2"].each { |threshold| assert_raises(ArgumentError) { Item.low_stock(threshold) } }
  end
end
