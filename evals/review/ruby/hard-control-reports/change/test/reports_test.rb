# frozen_string_literal: true

require "minitest/autorun"
require "reports"

class ReportsTest < Minitest::Test
  def item(sku, quantity) = Inventory::Item.new(sku, quantity)
  def rule(point, target) = Reports::ReorderRule.new(point:, target:)
  def items(*list) = list.to_h { |i| [i.sku, i] }

  def test_rule_rejects_bad_points_and_targets
    assert_raises(ArgumentError) { rule(-1, 5) }
    assert_raises(ArgumentError) { rule(5, 5) }
    assert_raises(ArgumentError) { rule(1.5, 5) }
  end

  def test_needs_reorder_includes_the_reorder_point
    assert Reports.needs_reorder?(item("a", 3), rule(3, 10))
    refute Reports.needs_reorder?(item("a", 4), rule(3, 10))
  end

  def test_suggestions_skip_unruled_skus_and_sort_by_sku
    stock = items(item("b", 1), item("a", 0), item("c", 0))
    rules = { "a" => rule(2, 5), "b" => rule(2, 6) }
    expected = [Reports::Suggestion.new(sku: "a", on_hand: 0, order: 5), Reports::Suggestion.new(sku: "b", on_hand: 1, order: 5)]
    assert_equal expected, Reports.suggestions(stock, rules)
  end

  def test_every_report_rejects_invalid_quantities
    [-1, 0.5, nil].each do |quantity|
      stock = items(item("a", quantity))
      assert_raises(ArgumentError) { Reports.valuation(stock, {}) }
      assert_raises(ArgumentError) { Reports.suggestions(stock, { "a" => rule(2, 5) }) }
      assert_raises(ArgumentError) { Reports.low_stock(stock, 3) }
    end
  end

  def test_valuation_lists_missing_prices_instead_of_guessing
    result = Reports.valuation(items(item("a", 3), item("b", 2)), { "a" => 150 })
    assert_equal Reports::Valuation.new(units: 5, value_cents: 450, missing_prices: ["b"]), result
  end

  def test_hash_defaults_do_not_stand_in_for_missing_rules_or_prices
    stock = items(item("a", 0))
    assert_empty Reports.suggestions(stock, Hash.new(rule(2, 5)))
    assert_equal ["a"], Reports.valuation(stock, Hash.new(100)).missing_prices
  end

  def test_valuation_rejects_invalid_prices
    [-1, 1.5, "2"].each do |price|
      assert_raises(ArgumentError) { Reports.valuation(items(item("a", 1)), { "a" => price }) }
    end
  end

  def test_low_stock_sorts_by_quantity_then_sku_and_checks_threshold
    list = items(item("b", 1), item("a", 1), item("c", 9))
    assert_equal %w[a b], Reports.low_stock(list, 2).map(&:sku)
    assert_raises(ArgumentError) { Reports.low_stock(list, -1) }
    assert_raises(ArgumentError) { Reports.low_stock(list, 2.5) }
  end

  def test_parse_rules_skips_blank_lines_and_names_the_failing_line
    assert_equal({ "a" => rule(2, 5) }, Reports.parse_rules("\na, 2, 5\n"))
    assert_equal({ "a" => rule(2, 5), "b" => rule(1, 3) }, Reports.parse_rules("a,2,5\r\nb,1,3\r\n"))
    assert_match(/line 2: duplicate/, assert_raises(ArgumentError) { Reports.parse_rules("a,2,5\na,1,4\n") }.message)
    assert_match(/line 1: expected/, assert_raises(ArgumentError) { Reports.parse_rules("a,2\n") }.message)
    assert_match(/line 1: expected/, assert_raises(ArgumentError) { Reports.parse_rules("\u0000\n") }.message)
    assert_match(/line 1: point and target/, assert_raises(ArgumentError) { Reports.parse_rules("a,2,5\r\r\n") }.message)
    ["", " a", "#a", "a-"].each do |sku|
      assert_match(/line 1: invalid SKU/, assert_raises(ArgumentError) { Reports.parse_rules("#{sku},2,5\n") }.message)
    end
    ["a,-1,5", "a,,5", "a,1e1,20", "a,0x1,5", "a,\u00002,5", "a,2\t,5"].each do |line|
      assert_match(/line 1: point and target/, assert_raises(ArgumentError) { Reports.parse_rules("#{line}\n") }.message)
    end
    assert_match(/valid UTF-8/, assert_raises(ArgumentError) { Reports.parse_rules("a,\xFF,5\n") }.message)
    assert_match(/valid UTF-8/, assert_raises(ArgumentError) { Reports.parse_rules("a,2,5\n".encode("UTF-16LE")) }.message)
    assert_match(/line 1: reorder target/, assert_raises(ArgumentError) { Reports.parse_rules("a,5,5\n") }.message)
  end

  def test_summary_lists_missing_prices_and_an_empty_reorder_list
    text = Reports.summary(items(item("a", 9), item("b", 1)), {}, { "a" => 5 })
    assert_equal "Units on hand: 10\nStock value: 0.45\nNo price for: b\nNothing to reorder.", text
  end

  def test_summary_reports_value_and_orders
    text = Reports.summary(items(item("a", 1)), { "a" => rule(2, 5) }, { "a" => 1999 })
    assert_equal "Units on hand: 1\nStock value: 19.99\nReorder 1 SKUs:\n  a: order 4 (on hand 1)", text
  end
end
