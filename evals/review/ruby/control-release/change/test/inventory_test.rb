# frozen_string_literal: true

require "json"
require "minitest/autorun"
require "tmpdir"
require "inventory"

class InventoryTest < Minitest::Test
  def stock(*pairs)
    pairs.to_h { |sku, quantity| [sku, Inventory::Item.new(sku, quantity)] }
  end

  def test_reserve_reduces_quantity
    assert_equal 3, Inventory.reserve(stock(["a", 5]), "a", 2).quantity
  end

  def test_reserve_rejects_more_than_stock
    assert_raises(Inventory::OutOfStock) { Inventory.reserve(stock(["a", 1]), "a", 2) }
  end

  def test_reserve_rejects_invalid_amounts
    [0, -1, 0.5, "2", nil].each do |amount|
      assert_raises(ArgumentError) { Inventory.reserve(stock(["a", 1]), "a", amount) }
    end
  end

  def test_reserve_rejects_unknown_sku
    assert_raises(KeyError) { Inventory.reserve(stock(["a", 1]), "b", 1) }
  end

  def test_release_returns_units_to_stock
    assert_equal 3, Inventory.release(stock(["a", 1]), "a", 2).quantity
  end

  def test_release_rejects_unknown_skus_and_invalid_amounts
    assert_raises(KeyError) { Inventory.release(stock(["a", 1]), "b", 1) }
    [0, -1, 0.5, "2"].each do |amount|
      assert_raises(ArgumentError) { Inventory.release(stock(["a", 1]), "a", amount) }
    end
  end

  def test_save_and_load_round_trip
    Dir.mktmpdir do |dir|
      path = File.join(dir, "items.json")
      Inventory.save_items(path, stock(["a", 3]))
      assert_equal 3, JSON.parse(File.read(path)).first["quantity"]
      assert_equal 3, Inventory.load_items(path)["a"].quantity
      assert_equal ["items.json"], Dir.children(dir)
    end
  end

  def test_load_rejects_bad_rows
    cases = {
      [{ "sku" => "a", "quantity" => 1 }, { "sku" => "a", "quantity" => 2 }] => /duplicate/,
      [{ "sku" => " a", "quantity" => 1 }] => /invalid SKU/,
      [{ "sku" => 7, "quantity" => 1 }] => /invalid SKU/,
      [{ "sku" => "a", "quantity" => -1 }] => /non-negative integer/,
      [{ "sku" => "a", "quantity" => 2.5 }] => /non-negative integer/,
      [{ "sku" => "a", "quantity" => "3" }] => /non-negative integer/,
      ["a"] => /must be an object/,
    }
    Dir.mktmpdir do |dir|
      path = File.join(dir, "items.json")
      cases.each do |rows, message|
        File.write(path, JSON.generate(rows))
        error = assert_raises(ArgumentError) { Inventory.load_items(path) }
        assert_match message, error.message
      end
    end
  end
end
