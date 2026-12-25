require "test_helper"

class ItemsControllerTest < ActionDispatch::IntegrationTest
  test "index lists items by SKU with their supplier" do
    make_item(sku: "B-1", name: "Bolt")
    make_item(sku: "A-1", name: "Anchor")
    get items_path
    assert_response :success
    assert_equal %w[A-1 B-1], css_select("tbody tr td:first-child").map(&:text)
    assert_select "tbody td", text: "Acme", count: 2
  end

  test "index escapes item names" do
    make_item(name: "<script>alert(1)</script>")
    get items_path
    assert_not_includes response.body, "<script>alert(1)</script>"
  end

  test "reserve takes stock and redirects with a notice" do
    item = make_item(quantity: 5)
    post reserve_item_path(item), params: { amount: "2" }
    assert_redirected_to item_path(item)
    assert_equal 3, item.reload.quantity
    assert_equal "Reserved 2 units.", flash[:notice]
  end

  test "reserve rejects bad amounts and overselling without changing stock" do
    item = make_item(quantity: 1)
    ["0", "abc", "1.5"].each do |amount|
      post reserve_item_path(item), params: { amount: }
      assert_equal "Enter a positive whole number of units.", flash[:alert]
    end
    post reserve_item_path(item), params: { amount: "2" }
    assert_equal "Not enough stock.", flash[:alert]
    assert_equal 1, item.reload.quantity
  end

  test "index filters by supplier" do
    make_item(sku: "A-1", name: "Anchor")
    other = Supplier.create!(name: "Bolts Ltd")
    Item.create!(sku: "B-1", name: "Bolt", quantity: 1, supplier: other)
    get items_path, params: { supplier_id: other.id }
    assert_equal %w[B-1], css_select("tbody tr td:first-child").map(&:text)
  end

  test "index rejects a malformed supplier filter" do
    get items_path, params: { supplier_id: "1abc" }
    assert_response :bad_request
    get items_path, params: { supplier_id: %w[1 2] }
    assert_response :bad_request
    get "#{items_path}?supplier_id[]"
    assert_response :bad_request
  end
end
