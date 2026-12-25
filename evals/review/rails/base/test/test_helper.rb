ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

module ActiveSupport
  class TestCase
    def supplier
      @supplier ||= Supplier.create!(name: "Acme")
    end

    def make_item(sku: "A-1", name: "Widget", quantity: 5)
      Item.create!(sku:, name:, quantity:, supplier:)
    end
  end
end
